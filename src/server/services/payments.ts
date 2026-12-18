import "server-only";
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { db } from "@/lib/db";
import { splitDeposit } from "@/lib/money";
import { convertToNgnMinor, getRateToNgn } from "@/server/services/fx";
import { initializeTransaction } from "@/server/services/paystack";
import { notifyDepositPaid } from "@/server/services/notifications";

const MAX_KOBO = 2_000_000_000; // stays inside the Int column

const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Shared by deposits and invoices: converts to naira, records a pending payment, asks Paystack for a checkout URL. */
async function startCheckout(args: {
  userId: string;
  proposalId: string;
  invoiceId: string | null;
  kind: "DEPOSIT" | "BALANCE";
  currency: string;
  amountMinor: number;
  email: string;
  callbackPath: string;
}): Promise<string> {
  const fx = await getRateToNgn(args.currency);
  const ngnAmountMinor = convertToNgnMinor(args.amountMinor, args.currency, fx.rate);
  if (ngnAmountMinor <= 0 || ngnAmountMinor > MAX_KOBO) {
    throw new Error("Converted amount is out of range");
  }

  // Letters, digits and hyphens only: Paystack rejects other characters in references.
  const reference = `zf-${randomBytes(12).toString("hex")}`;

  const payment = await db.payment.create({
    data: {
      userId: args.userId,
      proposalId: args.proposalId,
      invoiceId: args.invoiceId,
      kind: args.kind,
      status: "PENDING",
      currency: args.currency,
      amountMinor: args.amountMinor,
      ngnAmountMinor,
      fxRate: fx.rate.toFixed(6),
      fxRateSource: fx.source,
      fxRateAt: fx.at,
      paystackReference: reference,
    },
  });

  try {
    const init = await initializeTransaction({
      email: args.email,
      amountKobo: ngnAmountMinor,
      reference,
      callbackUrl: `${appUrl()}${args.callbackPath}`,
      metadata: {
        proposalId: args.proposalId,
        invoiceId: args.invoiceId,
        paymentId: payment.id,
        kind: args.kind,
      },
    });

    await db.$transaction([
      db.payment.update({ where: { id: payment.id }, data: { paystackAccessCode: init.accessCode } }),
      db.payment.updateMany({
        where: {
          proposalId: args.proposalId,
          kind: args.kind,
          invoiceId: args.invoiceId,
          status: "PENDING",
          id: { not: payment.id },
        },
        data: { status: "ABANDONED" },
      }),
    ]);
    return init.authorizationUrl;
  } catch (e) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    throw e;
  }
}

/** Returns Paystack's checkout URL, or null if the deposit is already paid. */
export async function createDepositCheckout(proposalId: string): Promise<string | null> {
  const p = await db.proposal.findUnique({ where: { id: proposalId }, include: { client: true } });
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
    callbackPath: `/p/${p.token}/paid`,
  });
}

/** Returns Paystack's checkout URL, or null if the invoice is already paid. */
export async function createInvoiceCheckout(invoiceId: string): Promise<string | null> {
  const inv = await db.invoice.findUnique({ where: { id: invoiceId }, include: { client: true } });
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
    callbackPath: `/i/${inv.token}/paid`,
  });
}

export type PaymentFacts = {
  reference: string;
  amount: number; // kobo, as reported by Paystack
  currency: string;
  channel: string | null;
  paidAt: string | null;
  gatewayResponse: string | null;
};

/** Safe to call many times (return page and webhook both use it). Only the first call records the payment. */
export async function recordPaymentSuccess(
  f: PaymentFacts,
): Promise<"recorded" | "already" | "unknown" | "mismatch"> {
  const pay = await db.payment.findUnique({
    where: { paystackReference: f.reference },
    include: {
      proposal: { include: { client: true } },
      user: {
        select: {
          email: true,
          businessName: true,
          telegramChatId: true,
          notifyEmail: true,
          notifyTelegram: true,
        },
      },
    },
  });
  if (!pay) return "unknown";

  if (f.currency !== "NGN" || f.amount !== pay.ngnAmountMinor) {
    console.error("Payment amount mismatch", {
      reference: f.reference,
      expected: pay.ngnAmountMinor,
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
      await notifyDepositPaid({
        owner: pay.user,
        kind: pay.kind,
        clientName: pay.proposal.client.name,
        clientEmail: pay.proposal.client.email,
        proposalTitle: pay.proposal.title,
        currency: pay.currency,
        amountMinor: pay.amountMinor,
        ngnAmountMinor: pay.ngnAmountMinor,
        channel: f.channel,
        duplicate,
      });
    } catch (e) {
      console.error("Payment notification failed", e);
    }
  });

  return "recorded";
}