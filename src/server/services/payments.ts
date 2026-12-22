import "server-only";
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { db } from "@/lib/db";
import { fromMinor, splitDeposit, toMinor } from "@/lib/money";
import { SUPPORT_DAYS } from "@/lib/invoice";
import { contactEmails } from "@/lib/contact";
import { providerFor } from "@/lib/payment-provider";
import { newToken } from "@/lib/tokens";
import { convertToNgnMinor, getRateToNgn } from "@/server/services/fx";
import { initializeTransaction, verifyTransaction } from "@/server/services/paystack";
import { initializeFlutterwave, verifyFlutterwaveByRef } from "@/server/services/flutterwave";
import { notifyPaymentReceived } from "@/server/services/payment-notifications";

const DAY = 24 * 60 * 60 * 1000;
const MAX_KOBO = 2_000_000_000; // stays inside the Int column

const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

type CheckoutArgs = {
  userId: string;
  proposalId: string;
  invoiceId: string | null;
  kind: "DEPOSIT" | "BALANCE";
  currency: string;
  amountMinor: number;
  email: string;
  clientName: string;
  business: string;
  title: string;
  returnPath: string;
};

/** Picks the provider, records a pending payment, and returns the provider's checkout URL. */
async function startCheckout(a: CheckoutArgs): Promise<string> {
  const provider = providerFor(a.currency);
  // Letters, digits and hyphens only: both providers accept this format for references.
  const reference = `zf-${randomBytes(12).toString("hex")}`;

  let chargeCurrency = "NGN";
  let ngnAmountMinor = 0;
  let fx = { rate: 1, source: "direct", at: new Date() };

  if (provider === "paystack") {
    const q = await getRateToNgn(a.currency);
    ngnAmountMinor = convertToNgnMinor(a.amountMinor, a.currency, q.rate);
    if (ngnAmountMinor <= 0 || ngnAmountMinor > MAX_KOBO) {
      throw new Error("Converted amount is out of range");
    }
    fx = { rate: q.rate, source: q.source, at: q.at };
  } else {
    chargeCurrency = a.currency;
    ngnAmountMinor = a.currency === "NGN" ? a.amountMinor : 0;
    if (a.amountMinor <= 0 || a.amountMinor > MAX_KOBO) throw new Error("Amount is out of range");
  }

  const payment = await db.payment.create({
    data: {
      userId: a.userId,
      proposalId: a.proposalId,
      invoiceId: a.invoiceId,
      kind: a.kind,
      status: "PENDING",
      provider,
      chargeCurrency,
      currency: a.currency,
      amountMinor: a.amountMinor,
      ngnAmountMinor,
      fxRate: fx.rate.toFixed(6),
      fxRateSource: fx.source,
      fxRateAt: fx.at,
      paystackReference: reference, // holds the reference for either provider
    },
  });

  try {
    let url: string;
    let accessCode: string | null = null;

    if (provider === "flutterwave") {
      const init = await initializeFlutterwave({
        reference,
        amount: fromMinor(a.amountMinor, a.currency),
        currency: a.currency,
        redirectUrl: `${appUrl()}${a.returnPath}`,
        email: a.email,
        name: a.clientName,
        title: a.business,
        description: a.title,
      });
      url = init.link;
    } else {
      const init = await initializeTransaction({
        email: a.email,
        amountKobo: ngnAmountMinor,
        reference,
        callbackUrl: `${appUrl()}${a.returnPath}`,
        metadata: {
          proposalId: a.proposalId,
          invoiceId: a.invoiceId,
          paymentId: payment.id,
          kind: a.kind,
        },
      });
      url = init.authorizationUrl;
      accessCode = init.accessCode || null;
    }

    await db.$transaction([
      db.payment.update({ where: { id: payment.id }, data: { paystackAccessCode: accessCode } }),
      db.payment.updateMany({
        where: {
          proposalId: a.proposalId,
          kind: a.kind,
          invoiceId: a.invoiceId,
          status: "PENDING",
          id: { not: payment.id },
        },
        data: { status: "ABANDONED" },
      }),
    ]);
    return url;
  } catch (e) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    throw e;
  }
}

/** Returns the checkout URL, or null if the deposit is already paid. */
export async function createDepositCheckout(proposalId: string): Promise<string | null> {
  const p = await db.proposal.findUnique({
    where: { id: proposalId },
    include: { client: true, user: { select: { businessName: true, name: true } } },
  });
  if (!p || p.status !== "ACCEPTED") throw new Error("Proposal is not accepted");

  const alreadyPaid = await db.payment.findFirst({
    where: { proposalId: p.id, kind: "DEPOSIT", status: "SUCCESS" },
    select: { id: true },
  });
  if (alreadyPaid) return null;

  const { deposit } = splitDeposit(p.totalMinor, p.depositPercent);
  if (deposit <= 0) throw new Error("Deposit amount is zero");

  return startCheckout({
    userId: p.userId,
    proposalId: p.id,
    invoiceId: null,
    kind: "DEPOSIT",
    currency: p.currency,
    amountMinor: deposit,
    email: p.client.email,
    clientName: p.client.name,
    business: p.user.businessName || p.user.name,
    title: p.title,
    returnPath: `/p/${p.token}/paid`,
  });
}

/** Returns the checkout URL, or null if the invoice is already paid. */
export async function createInvoiceCheckout(invoiceId: string): Promise<string | null> {
  const inv = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      client: true,
      proposal: { select: { title: true } },
      user: { select: { businessName: true, name: true } },
    },
  });
  if (!inv) throw new Error("Invoice not found");
  if (inv.status === "PAID") return null;
  if (inv.status !== "SENT" && inv.status !== "OVERDUE") throw new Error("Invoice is not payable");
  if (inv.amountMinor <= 0) throw new Error("Invoice amount is zero");

  const alreadyPaid = await db.payment.findFirst({
    where: { invoiceId: inv.id, status: "SUCCESS" },
    select: { id: true },
  });
  if (alreadyPaid) return null;

  return startCheckout({
    userId: inv.userId,
    proposalId: inv.proposalId,
    invoiceId: inv.id,
    kind: "BALANCE",
    currency: inv.currency,
    amountMinor: inv.amountMinor,
    email: inv.client.email,
    clientName: inv.client.name,
    business: inv.user.businessName || inv.user.name,
    title: inv.proposal.title,
    returnPath: `/i/${inv.token}/paid`,
  });
}

export type PaymentFacts = {
  reference: string;
  amount: number; // minor units of `currency`
  currency: string;
  channel: string | null;
  paidAt: string | null;
  gatewayResponse: string | null;
};

export type RecordResult = "recorded" | "already" | "unknown" | "mismatch";

async function ensureFeedbackLink(userId: string, proposalId: string): Promise<string | null> {
  let fb = await db.feedback.findUnique({ where: { proposalId } });
  if (!fb) {
    try {
      fb = await db.feedback.create({ data: { userId, proposalId, token: newToken() } });
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      fb = await db.feedback.findUnique({ where: { proposalId } });
    }
  }
  if (!fb || fb.submittedAt) return null;
  return `${appUrl()}/feedback/${fb.token}`;
}

/** Safe to call many times (return page and webhooks all use it). Only the first call records the payment. */
export async function recordPaymentSuccess(f: PaymentFacts): Promise<RecordResult> {
  const pay = await db.payment.findUnique({
    where: { paystackReference: f.reference },
    include: {
      proposal: { include: { client: true } },
      user: {
        select: {
          email: true,
          publicEmail: true,
          secondaryEmail: true,
          businessName: true,
          name: true,
          telegramChatId: true,
          notifyEmail: true,
          notifyTelegram: true,
        },
      },
    },
  });
  if (!pay) return "unknown";

  // What we asked the provider to charge: naira for Paystack, the client's own currency for direct charges.
  const expectedCurrency = pay.chargeCurrency;
  // Charged in the client's own currency: the quoted amount. Converted to naira: the naira amount.
  const expectedAmount = pay.chargeCurrency === pay.currency ? pay.amountMinor : pay.ngnAmountMinor;
  if (f.currency !== expectedCurrency || f.amount !== expectedAmount) {
    console.error("Payment amount mismatch", {
      reference: f.reference,
      expected: expectedAmount,
      expectedCurrency,
      got: f.amount,
      currency: f.currency,
    });
    return "mismatch";
  }

  const raw = JSON.parse(
    JSON.stringify({
      reference: f.reference,
      amount: f.amount,
      currency: f.currency,
      channel: f.channel,
      paid_at: f.paidAt,
      gateway_response: f.gatewayResponse,
    }),
  );

  const parsed = f.paidAt ? new Date(f.paidAt) : new Date();
  const paidAt = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  // The payment and its invoice are updated together, so one can never be paid without the other.
  const first = await db.$transaction(async (tx) => {
    const res = await tx.payment.updateMany({
      where: { id: pay.id, status: { not: "SUCCESS" } },
      data: { status: "SUCCESS", paidAt, channel: f.channel, rawEvent: raw },
    });
    if (res.count === 0) return false;
    if (pay.invoiceId) {
      await tx.invoice.updateMany({
        where: { id: pay.invoiceId, status: { not: "PAID" } },
        data: { status: "PAID", paidAt },
      });
    }
    return true;
  });
  if (!first) return "already";

  const duplicate =
    (await db.payment.count({
      where: {
        proposalId: pay.proposalId,
        kind: pay.kind,
        status: "SUCCESS",
        id: { not: pay.id },
        ...(pay.invoiceId ? { invoiceId: pay.invoiceId } : {}),
      },
    })) > 0;

  after(async () => {
    try {
      const feedbackUrl =
        pay.kind === "BALANCE" && !duplicate
          ? await ensureFeedbackLink(pay.userId, pay.proposalId)
          : null;
      await notifyPaymentReceived({
        owner: pay.user,
        replyTo: contactEmails(pay.user)[0],
        kind: pay.kind,
        clientName: pay.proposal.client.name,
        clientEmail: pay.proposal.client.email,
        proposalTitle: pay.proposal.title,
        currency: pay.currency,
        amountMinor: pay.amountMinor,
        chargeCurrency: pay.chargeCurrency,
        ngnAmountMinor: pay.ngnAmountMinor,
        channel: f.channel,
        provider: pay.provider,
        duplicate,
        supportUntil: pay.kind === "BALANCE" ? new Date(paidAt.getTime() + SUPPORT_DAYS * DAY) : null,
        feedbackUrl,
      });
    } catch (e) {
      console.error("Payment notification failed", e);
    }
  });

  return "recorded";
}

/** Asks the right provider whether this payment succeeded, and records it if so. Used by return pages and webhooks. */
export async function confirmPaymentByReference(
  reference: string,
): Promise<RecordResult | "pending"> {
  const pay = await db.payment.findUnique({
    where: { paystackReference: reference },
    select: { provider: true },
  });
  if (!pay) return "unknown";

  if (pay.provider === "flutterwave") {
    const v = await verifyFlutterwaveByRef(reference);
    if (!v || v.status !== "successful") return "pending";
    return recordPaymentSuccess({
      reference,
      amount: toMinor(Number(v.amount), v.currency),
      currency: v.currency,
      channel: v.payment_type ?? null,
      paidAt: v.created_at ?? null,
      gatewayResponse: v.processor_response ?? null,
    });
  }

  const v = await verifyTransaction(reference);
  if (v.status !== "success") return "pending";
  return recordPaymentSuccess({
    reference: v.reference,
    amount: v.amount,
    currency: v.currency,
    channel: v.channel,
    paidAt: v.paid_at,
    gatewayResponse: v.gateway_response,
  });
}