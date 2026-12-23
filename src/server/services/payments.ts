// import "server-only";
// import { randomBytes } from "node:crypto";
// import { after } from "next/server";
// import { db } from "@/lib/db";
// import { fromMinor, splitDeposit, toMinor } from "@/lib/money";
// import { SUPPORT_DAYS } from "@/lib/invoice";
// import { contactEmails } from "@/lib/contact";
// import { providerFor } from "@/lib/payment-provider";
// import { newToken } from "@/lib/tokens";
// import { convertToNgnMinor, getRateToNgn } from "@/server/services/fx";
// import { initializeTransaction, verifyTransaction } from "@/server/services/paystack";
// import { initializeFlutterwave, verifyFlutterwaveByRef } from "@/server/services/flutterwave";
// import { notifyPaymentReceived } from "@/server/services/payment-notifications";

// const DAY = 24 * 60 * 60 * 1000;
// const MAX_KOBO = 2_000_000_000; // stays inside the Int column

// const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

// function isUniqueViolation(e: unknown) {
//   return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
// }

// type CheckoutArgs = {
//   userId: string;
//   proposalId: string;
//   invoiceId: string | null;
//   kind: "DEPOSIT" | "BALANCE";
//   currency: string;
//   amountMinor: number;
//   email: string;
//   clientName: string;
//   business: string;
//   title: string;
//   returnPath: string;
// };

// /** Picks the provider, records a pending payment, and returns the provider's checkout URL. */
// async function startCheckout(a: CheckoutArgs): Promise<string> {
//   const provider = providerFor(a.currency);
//   // Letters, digits and hyphens only: both providers accept this format for references.
//   const reference = `zf-${randomBytes(12).toString("hex")}`;

//   let chargeCurrency = "NGN";
//   let ngnAmountMinor = 0;
//   let fx = { rate: 1, source: "direct", at: new Date() };

//   if (provider === "paystack") {
//     const q = await getRateToNgn(a.currency);
//     ngnAmountMinor = convertToNgnMinor(a.amountMinor, a.currency, q.rate);
//     if (ngnAmountMinor <= 0 || ngnAmountMinor > MAX_KOBO) {
//       throw new Error("Converted amount is out of range");
//     }
//     fx = { rate: q.rate, source: q.source, at: q.at };
//   } else {
//     chargeCurrency = a.currency;
//     ngnAmountMinor = a.currency === "NGN" ? a.amountMinor : 0;
//     if (a.amountMinor <= 0 || a.amountMinor > MAX_KOBO) throw new Error("Amount is out of range");
//   }

//   const payment = await db.payment.create({
//     data: {
//       userId: a.userId,
//       proposalId: a.proposalId,
//       invoiceId: a.invoiceId,
//       kind: a.kind,
//       status: "PENDING",
//       provider,
//       chargeCurrency,
//       currency: a.currency,
//       amountMinor: a.amountMinor,
//       ngnAmountMinor,
//       fxRate: fx.rate.toFixed(6),
//       fxRateSource: fx.source,
//       fxRateAt: fx.at,
//       paystackReference: reference, // holds the reference for either provider
//     },
//   });

//   try {
//     let url: string;
//     let accessCode: string | null = null;

//     if (provider === "flutterwave") {
//       const init = await initializeFlutterwave({
//         reference,
//         amount: fromMinor(a.amountMinor, a.currency),
//         currency: a.currency,
//         redirectUrl: `${appUrl()}${a.returnPath}`,
//         email: a.email,
//         name: a.clientName,
//         title: a.business,
//         description: a.title,
//       });
//       url = init.link;
//     } else {
//       const init = await initializeTransaction({
//         email: a.email,
//         amountKobo: ngnAmountMinor,
//         reference,
//         callbackUrl: `${appUrl()}${a.returnPath}`,
//         metadata: {
//           proposalId: a.proposalId,
//           invoiceId: a.invoiceId,
//           paymentId: payment.id,
//           kind: a.kind,
//         },
//       });
//       url = init.authorizationUrl;
//       accessCode = init.accessCode || null;
//     }

//     await db.$transaction([
//       db.payment.update({ where: { id: payment.id }, data: { paystackAccessCode: accessCode } }),
//       db.payment.updateMany({
//         where: {
//           proposalId: a.proposalId,
//           kind: a.kind,
//           invoiceId: a.invoiceId,
//           status: "PENDING",
//           id: { not: payment.id },
//         },
//         data: { status: "ABANDONED" },
//       }),
//     ]);
//     return url;
//   } catch (e) {
//     await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
//     throw e;
//   }
// }

// /** Returns the checkout URL, or null if the deposit is already paid. */
// export async function createDepositCheckout(proposalId: string): Promise<string | null> {
//   const p = await db.proposal.findUnique({
//     where: { id: proposalId },
//     include: { client: true, user: { select: { businessName: true, name: true } } },
//   });
//   if (!p || p.status !== "ACCEPTED") throw new Error("Proposal is not accepted");

//   const alreadyPaid = await db.payment.findFirst({
//     where: { proposalId: p.id, kind: "DEPOSIT", status: "SUCCESS" },
//     select: { id: true },
//   });
//   if (alreadyPaid) return null;

//   const { deposit } = splitDeposit(p.totalMinor, p.depositPercent);
//   if (deposit <= 0) throw new Error("Deposit amount is zero");

//   return startCheckout({
//     userId: p.userId,
//     proposalId: p.id,
//     invoiceId: null,
//     kind: "DEPOSIT",
//     currency: p.currency,
//     amountMinor: deposit,
//     email: p.client.email,
//     clientName: p.client.name,
//     business: p.user.businessName || p.user.name,
//     title: p.title,
//     returnPath: `/p/${p.token}/paid`,
//   });
// }

// /** Returns the checkout URL, or null if the invoice is already paid. */
// export async function createInvoiceCheckout(invoiceId: string): Promise<string | null> {
//   const inv = await db.invoice.findUnique({
//     where: { id: invoiceId },
//     include: {
//       client: true,
//       proposal: { select: { title: true } },
//       user: { select: { businessName: true, name: true } },
//     },
//   });
//   if (!inv) throw new Error("Invoice not found");
//   if (inv.status === "PAID") return null;
//   if (inv.status !== "SENT" && inv.status !== "OVERDUE") throw new Error("Invoice is not payable");
//   if (inv.amountMinor <= 0) throw new Error("Invoice amount is zero");

//   const alreadyPaid = await db.payment.findFirst({
//     where: { invoiceId: inv.id, status: "SUCCESS" },
//     select: { id: true },
//   });
//   if (alreadyPaid) return null;

//   return startCheckout({
//     userId: inv.userId,
//     proposalId: inv.proposalId,
//     invoiceId: inv.id,
//     kind: "BALANCE",
//     currency: inv.currency,
//     amountMinor: inv.amountMinor,
//     email: inv.client.email,
//     clientName: inv.client.name,
//     business: inv.user.businessName || inv.user.name,
//     title: inv.proposal.title,
//     returnPath: `/i/${inv.token}/paid`,
//   });
// }

// export type PaymentFacts = {
//   reference: string;
//   amount: number; // minor units of `currency`
//   currency: string;
//   channel: string | null;
//   paidAt: string | null;
//   gatewayResponse: string | null;
// };

// export type RecordResult = "recorded" | "already" | "unknown" | "mismatch";

// async function ensureFeedbackLink(userId: string, proposalId: string): Promise<string | null> {
//   let fb = await db.feedback.findUnique({ where: { proposalId } });
//   if (!fb) {
//     try {
//       fb = await db.feedback.create({ data: { userId, proposalId, token: newToken() } });
//     } catch (e) {
//       if (!isUniqueViolation(e)) throw e;
//       fb = await db.feedback.findUnique({ where: { proposalId } });
//     }
//   }
//   if (!fb || fb.submittedAt) return null;
//   return `${appUrl()}/feedback/${fb.token}`;
// }

// /** Safe to call many times (return page and webhooks all use it). Only the first call records the payment. */
// export async function recordPaymentSuccess(f: PaymentFacts): Promise<RecordResult> {
//   const pay = await db.payment.findUnique({
//     where: { paystackReference: f.reference },
//     include: {
//       proposal: { include: { client: true } },
//       user: {
//         select: {
//           email: true,
//           publicEmail: true,
//           secondaryEmail: true,
//           businessName: true,
//           name: true,
//           telegramChatId: true,
//           notifyEmail: true,
//           notifyTelegram: true,
//         },
//       },
//     },
//   });
//   if (!pay) return "unknown";

//   // What we asked the provider to charge: naira for Paystack, the client's own currency for direct charges.
//   const expectedCurrency = pay.chargeCurrency;
//   // Charged in the client's own currency: the quoted amount. Converted to naira: the naira amount.
//   const expectedAmount = pay.chargeCurrency === pay.currency ? pay.amountMinor : pay.ngnAmountMinor;
//   if (f.currency !== expectedCurrency || f.amount !== expectedAmount) {
//     console.error("Payment amount mismatch", {
//       reference: f.reference,
//       expected: expectedAmount,
//       expectedCurrency,
//       got: f.amount,
//       currency: f.currency,
//     });
//     return "mismatch";
//   }

//   const raw = JSON.parse(
//     JSON.stringify({
//       reference: f.reference,
//       amount: f.amount,
//       currency: f.currency,
//       channel: f.channel,
//       paid_at: f.paidAt,
//       gateway_response: f.gatewayResponse,
//     }),
//   );

//   const parsed = f.paidAt ? new Date(f.paidAt) : new Date();
//   const paidAt = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

//   // The payment and its invoice are updated together, so one can never be paid without the other.
//   const first = await db.$transaction(async (tx) => {
//     const res = await tx.payment.updateMany({
//       where: { id: pay.id, status: { not: "SUCCESS" } },
//       data: { status: "SUCCESS", paidAt, channel: f.channel, rawEvent: raw },
//     });
//     if (res.count === 0) return false;
//     if (pay.invoiceId) {
//       await tx.invoice.updateMany({
//         where: { id: pay.invoiceId, status: { not: "PAID" } },
//         data: { status: "PAID", paidAt },
//       });
//     }
//     return true;
//   });
//   if (!first) return "already";

//   const duplicate =
//     (await db.payment.count({
//       where: {
//         proposalId: pay.proposalId,
//         kind: pay.kind,
//         status: "SUCCESS",
//         id: { not: pay.id },
//         ...(pay.invoiceId ? { invoiceId: pay.invoiceId } : {}),
//       },
//     })) > 0;

//   after(async () => {
//     try {
//       const feedbackUrl =
//         pay.kind === "BALANCE" && !duplicate
//           ? await ensureFeedbackLink(pay.userId, pay.proposalId)
//           : null;
//       await notifyPaymentReceived({
//         owner: pay.user,
//         replyTo: contactEmails(pay.user)[0],
//         kind: pay.kind,
//         clientName: pay.proposal.client.name,
//         clientEmail: pay.proposal.client.email,
//         proposalTitle: pay.proposal.title,
//         currency: pay.currency,
//         amountMinor: pay.amountMinor,
//         chargeCurrency: pay.chargeCurrency,
//         ngnAmountMinor: pay.ngnAmountMinor,
//         channel: f.channel,
//         provider: pay.provider,
//         duplicate,
//         supportUntil: pay.kind === "BALANCE" ? new Date(paidAt.getTime() + SUPPORT_DAYS * DAY) : null,
//         feedbackUrl,
//       });
//     } catch (e) {
//       console.error("Payment notification failed", e);
//     }
//   });

//   return "recorded";
// }

// /** Asks the right provider whether this payment succeeded, and records it if so. Used by return pages and webhooks. */
// export async function confirmPaymentByReference(
//   reference: string,
// ): Promise<RecordResult | "pending"> {
//   const pay = await db.payment.findUnique({
//     where: { paystackReference: reference },
//     select: { provider: true },
//   });
//   if (!pay) return "unknown";

//   if (pay.provider === "flutterwave") {
//     const v = await verifyFlutterwaveByRef(reference);
//     if (!v || v.status !== "successful") return "pending";
//     return recordPaymentSuccess({
//       reference,
//       amount: toMinor(Number(v.amount), v.currency),
//       currency: v.currency,
//       channel: v.payment_type ?? null,
//       paidAt: v.created_at ?? null,
//       gatewayResponse: v.processor_response ?? null,
//     });
//   }

//   const v = await verifyTransaction(reference);
//   if (v.status !== "success") return "pending";
//   return recordPaymentSuccess({
//     reference: v.reference,
//     amount: v.amount,
//     currency: v.currency,
//     channel: v.channel,
//     paidAt: v.paid_at,
//     gatewayResponse: v.gateway_response,
//   });
// }


import "server-only";
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { fromMinor, splitDeposit, toMinor } from "@/lib/money";
import { SUPPORT_DAYS } from "@/lib/invoice";
import { contactEmails } from "@/lib/contact";
import { providerFor } from "@/lib/payment-provider";
import { newToken } from "@/lib/tokens";
import { MANUAL_METHODS } from "@/lib/crypto-wallets";
import { convertToNgnMinor, getRateToNgn } from "@/server/services/fx";
import { initializeTransaction, verifyTransaction } from "@/server/services/paystack";
import { initializeFlutterwave, verifyFlutterwaveByRef } from "@/server/services/flutterwave";
import { notifyPaymentReceived } from "@/server/services/payment-notifications";

const DAY = 24 * 60 * 60 * 1000;
const MAX_MINOR = 2_000_000_000;
const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const normalize = (s: string) => s.trim().toUpperCase();

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

/**
 * Every mutation of a proposal's payment obligations uses the same row lock.
 * Keep network requests and notifications OUTSIDE this transaction.
 */
export async function withProposalPaymentLock<T>(
  proposalId: string,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return db.$transaction(
    async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "Proposal" WHERE "id" = ${proposalId} FOR UPDATE
      `;
      if (!rows.length) throw new Error("Proposal not found");
      return work(tx);
    },
    { isolationLevel: "ReadCommitted", maxWait: 10000, timeout: 20000 },
  );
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

type PaymentScope = Pick<CheckoutArgs, "proposalId" | "invoiceId" | "kind">;

function scope(a: PaymentScope) {
  return { proposalId: a.proposalId, invoiceId: a.invoiceId, kind: a.kind };
}

/** Read fresh state after acquiring the proposal lock. */
async function checkoutStillDue(tx: Prisma.TransactionClient, a: CheckoutArgs) {
  if (await tx.payment.findFirst({
    where: { ...scope(a), status: "SUCCESS" },
    select: { id: true },
  })) return false;

  if (a.invoiceId) {
    const inv = await tx.invoice.findUnique({ where: { id: a.invoiceId } });
    if (!inv || inv.userId !== a.userId || inv.proposalId !== a.proposalId ||
        inv.kind !== "BALANCE" || inv.amountMinor !== a.amountMinor ||
        normalize(inv.currency) !== a.currency) {
      throw new Error("Invoice payment details changed");
    }
    if (inv.status === "PAID") return false;
    if (inv.status !== "SENT" && inv.status !== "OVERDUE") {
      throw new Error("Invoice is not payable");
    }
  } else {
    const p = await tx.proposal.findUnique({ where: { id: a.proposalId } });
    if (!p || p.userId !== a.userId || p.status !== "ACCEPTED" ||
        normalize(p.currency) !== a.currency ||
        splitDeposit(p.totalMinor, p.depositPercent).deposit !== a.amountMinor) {
      throw new Error("Proposal payment details changed");
    }
  }
  return true;
}

/** Hosted checkout; Flutterwave charges directly and Paystack charges NGN. */
async function startCheckout(input: CheckoutArgs): Promise<string | null> {
  const a = { ...input, currency: normalize(input.currency) };
  const provider = providerFor(a.currency);
  const reference = `zf-${randomBytes(12).toString("hex")}`;

  if (!Number.isSafeInteger(a.amountMinor) || a.amountMinor <= 0 || a.amountMinor > MAX_MINOR) {
    throw new Error("Payment amount is out of range");
  }

  let chargeCurrency = a.currency;
  let ngnAmountMinor = a.currency === "NGN" ? a.amountMinor : 0;
  let fx = { rate: 1, source: "direct", at: new Date() };

  if (provider === "paystack") {
    chargeCurrency = "NGN";
    const q = await getRateToNgn(a.currency);
    ngnAmountMinor = convertToNgnMinor(a.amountMinor, a.currency, q.rate);
    if (!Number.isSafeInteger(ngnAmountMinor) || ngnAmountMinor <= 0 || ngnAmountMinor > MAX_MINOR) {
      throw new Error("Converted amount is out of range");
    }
    fx = { rate: q.rate, source: q.source, at: q.at };
  }

  const payment = await withProposalPaymentLock(a.proposalId, async (tx) => {
    if (!(await checkoutStillDue(tx, a))) return null;
    return tx.payment.create({
      data: {
        userId: a.userId,
        ...scope(a),
        status: "PENDING",
        provider,
        chargeCurrency,
        currency: a.currency,
        amountMinor: a.amountMinor,
        ngnAmountMinor,
        fxRate: fx.rate.toFixed(6),
        fxRateSource: fx.source,
        fxRateAt: fx.at,
        paystackReference: reference,
      },
    });
  });

  if (!payment) return null;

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

    return await withProposalPaymentLock(a.proposalId, async (tx) => {
      const due = await checkoutStillDue(tx, a);
      if (!due) {
        await tx.payment.updateMany({
          where: { id: payment.id, status: "PENDING" },
          data: { status: "ABANDONED" },
        });
        return null;
      }
      const saved = await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { paystackAccessCode: accessCode },
      });
      if (!saved.count) throw new Error("This checkout was superseded. Please start a new payment.");

      // Supersede old ONLINE attempts only. Never erase reported manual transfers.
      await tx.payment.updateMany({
        where: {
          ...scope(a),
          status: "PENDING",
          provider: { not: "manual" },
          createdAt: { lt: payment.createdAt },
          id: { not: payment.id },
        },
        data: { status: "ABANDONED" },
      });
      return url;
    });
  } catch (e) {
    // Do not overwrite a success recorded by a concurrent webhook.
    await withProposalPaymentLock(a.proposalId, async (tx) => {
      await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: "FAILED" },
      });
    });
    throw e;
  }
}

export async function createDepositCheckout(proposalId: string): Promise<string | null> {
  const p = await db.proposal.findUnique({
    where: { id: proposalId },
    include: { client: true, user: { select: { businessName: true, name: true } } },
  });
  if (!p || p.status !== "ACCEPTED") throw new Error("Proposal is not accepted");
  if (await db.payment.findFirst({
    where: { proposalId: p.id, kind: "DEPOSIT", status: "SUCCESS" },
    select: { id: true },
  })) return null;
  const { deposit } = splitDeposit(p.totalMinor, p.depositPercent);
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
  if (inv.kind !== "BALANCE" || (inv.status !== "SENT" && inv.status !== "OVERDUE")) {
    throw new Error("Invoice is not payable");
  }
  if (await db.payment.findFirst({
    where: { invoiceId: inv.id, status: "SUCCESS" },
    select: { id: true },
  })) return null;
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
  amount: number;
  currency: string;
  channel: string | null;
  paidAt: string | null;
  gatewayResponse: string | null;
};

export type RecordResult = "recorded" | "already" | "unknown" | "mismatch";
type Gateway = "flutterwave" | "paystack" | "manual";
type Notice = {
  args: Parameters<typeof notifyPaymentReceived>[0];
  userId: string;
  proposalId: string;
};
type Recorded = { result: RecordResult; notice?: Notice };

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

function scheduleNotice(notice?: Notice) {
  if (!notice) return;
  after(async () => {
    try {
      const a = notice.args;
      if (a.kind === "BALANCE" && !a.duplicate && !a.reviewReason) {
        try {
          a.feedbackUrl = await ensureFeedbackLink(notice.userId, notice.proposalId);
        } catch (e) {
          console.error("Could not create feedback link", e);
        }
      }
      await notifyPaymentReceived(a);
    } catch (e) {
      console.error("Payment notification failed", e);
    }
  });
}

/** Caller must hold the proposal row lock. No network calls here. */
async function recordLocked(
  tx: Prisma.TransactionClient,
  f: PaymentFacts,
  expectedProvider: Gateway,
): Promise<Recorded> {
  const pay = await tx.payment.findUnique({
    where: { paystackReference: f.reference },
    include: {
      proposal: { include: { client: true } },
      invoice: true,
      user: { select: {
        email: true, publicEmail: true, secondaryEmail: true, businessName: true,
        name: true, telegramChatId: true, notifyEmail: true, notifyTelegram: true,
      } },
    },
  });
  if (!pay) return { result: "unknown" };
  if (pay.provider !== expectedProvider) return { result: "mismatch" };

  const expectedCurrency = normalize(pay.chargeCurrency);
  const expectedAmount = expectedCurrency === normalize(pay.currency) ? pay.amountMinor : pay.ngnAmountMinor;
  if (!Number.isSafeInteger(f.amount) || f.amount <= 0 ||
      normalize(f.currency) !== expectedCurrency || f.amount !== expectedAmount) {
    console.error("Payment verification mismatch", {
      reference: f.reference, expectedCurrency, expectedAmount, amount: f.amount, currency: f.currency,
    });
    return { result: "mismatch" };
  }

  if (pay.status === "SUCCESS") return { result: "already" };
  const previous = pay.rawEvent;
  if (previous && typeof previous === "object" && !Array.isArray(previous) &&
      previous.verifiedForReview === true) {
    return { result: "mismatch" };
  }

  // A genuine second payment must be recorded, not discarded.
  // Classify duplicates while the lock is held, before committing.
  const duplicate = Boolean(await tx.payment.findFirst({
    where: { ...scope(pay), status: "SUCCESS", id: { not: pay.id } },
    select: { id: true },
  })) || pay.invoice?.status === "PAID";

  let reviewReason: string | null = null;
  if (pay.kind === "BALANCE") {
    if (!pay.invoice || pay.invoice.status === "VOID" || pay.invoice.status === "DRAFT" ||
        pay.invoice.kind !== "BALANCE" || pay.invoice.proposalId !== pay.proposalId ||
        pay.invoice.userId !== pay.userId ||
        pay.invoice.amountMinor !== pay.amountMinor || normalize(pay.invoice.currency) !== normalize(pay.currency)) {
      reviewReason = "Payment received for a cancelled, unavailable or changed invoice. Verify the funds and reconcile or refund before treating the project as paid.";
    }
  } else if (pay.invoiceId || pay.proposal.status !== "ACCEPTED" ||
      normalize(pay.proposal.currency) !== normalize(pay.currency) ||
      splitDeposit(pay.proposal.totalMinor, pay.proposal.depositPercent).deposit !== pay.amountMinor) {
    reviewReason = "Payment received for a proposal whose payment details or status no longer match. Verify and reconcile before starting work.";
  }

  const parsed = f.paidAt ? new Date(f.paidAt) : new Date();
  const paidAt = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const res = await tx.payment.updateMany({
    where: { id: pay.id, status: { not: "SUCCESS" } },
    data: {
      // For a verified but unallocatable payment, retain evidence without
      // triggering existing SUCCESS-based fulfilment and receipt pages.
      status: reviewReason ? "PENDING" : "SUCCESS",
      paidAt,
      channel: f.channel,
      rawEvent: {
        reference: f.reference,
        amount: f.amount,
        currency: normalize(f.currency),
        channel: f.channel,
        paid_at: f.paidAt,
        gateway_response: f.gatewayResponse,
        declaration: pay.provider === "manual" ? pay.rawEvent ?? null : null,
        duplicate,
        reviewReason,
        verifiedForReview: Boolean(reviewReason),
      },
    },
  });
  if (!res.count) return { result: "already" };

  if (!duplicate && !reviewReason) {
    if (pay.invoiceId) {
      await tx.invoice.updateMany({
        where: { id: pay.invoiceId, status: { in: ["SENT", "OVERDUE"] } },
        data: { status: "PAID", paidAt },
      });
    }
    // A confirmed payment supersedes unpaid online attempts.
    // Other reported manual transfers remain visible for reconciliation.
    await tx.payment.updateMany({
      where: { ...scope(pay), status: "PENDING", provider: { not: "manual" } },
      data: { status: "ABANDONED" },
    });
  }

  return {
    result: reviewReason ? "mismatch" : "recorded",
    notice: {
      userId: pay.userId,
      proposalId: pay.proposalId,
      args: {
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
        reviewReason,
        supportUntil: pay.kind === "BALANCE" && !duplicate && !reviewReason
          ? new Date(paidAt.getTime() + SUPPORT_DAYS * DAY) : null,
        feedbackUrl: null,
      },
    },
  };
}

/** Trusted server callers must identify the provider that verified the payment. */
export async function recordPaymentSuccess(f: PaymentFacts, expectedProvider: Gateway): Promise<RecordResult> {
  const pay = await db.payment.findUnique({
    where: { paystackReference: f.reference },
    select: { proposalId: true, provider: true },
  });
  if (!pay) return "unknown";
  if (pay.provider !== expectedProvider) return "mismatch";
  const out = await withProposalPaymentLock(pay.proposalId, (tx) => recordLocked(tx, f, expectedProvider));
  scheduleNotice(out.notice);
  return out.result;
}

/** Owner confirmation is serialized with gateway confirmations and invoice operations. */
export async function confirmOwnerManualPayment(
  userId: string,
  target: { proposalId?: string; invoiceId?: string },
  method: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const fail = (error: string) => ({ ok: false as const, error });
  if (!(MANUAL_METHODS as readonly string[]).includes(method)) return fail("Invalid payment method.");
  if (!target.invoiceId && !target.proposalId) return fail("Select a payment target.");

  const proposalId = target.invoiceId
    ? (await db.invoice.findFirst({ where: { id: target.invoiceId, userId }, select: { proposalId: true } }))?.proposalId
    : target.proposalId;
  if (!proposalId || (target.proposalId && target.proposalId !== proposalId)) {
    return fail("Payment target not found.");
  }

  const out = await withProposalPaymentLock(proposalId, async (tx): Promise<{
    response: { ok: true } | { ok: false; error: string }; notice?: Notice;
  }> => {
    const p = await tx.proposal.findFirst({ where: { id: proposalId, userId } });
    if (!p || p.status !== "ACCEPTED") return { response: fail("Proposal is not accepted.") };

    let invoiceId: string | null = null;
    let kind: "DEPOSIT" | "BALANCE" = "DEPOSIT";
    let currency = normalize(p.currency);
    let amountMinor = splitDeposit(p.totalMinor, p.depositPercent).deposit;

    if (target.invoiceId) {
      const inv = await tx.invoice.findFirst({ where: { id: target.invoiceId, proposalId, userId } });
      if (!inv || inv.kind !== "BALANCE" || (inv.status !== "SENT" && inv.status !== "OVERDUE")) {
        return { response: fail("This invoice cannot be marked paid.") };
      }
      invoiceId = inv.id;
      kind = "BALANCE";
      currency = normalize(inv.currency);
      amountMinor = inv.amountMinor;
    }
    if (amountMinor <= 0) return { response: fail("The amount is zero.") };
    if (["USDC", "USDT", "RLUSD"].includes(method) && currency !== "USD") {
      return { response: fail("Stablecoin payments are for USD only.") };
    }

    const where = { proposalId, invoiceId, kind };
    if (await tx.payment.findFirst({ where: { ...where, status: "SUCCESS" }, select: { id: true } })) {
      return { response: fail("This payment has already been recorded. If you received another transfer, reconcile it separately.") };
    }
    const declared = await tx.payment.findFirst({
      where: { ...where, userId, provider: "manual", status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    if (declared && (declared.amountMinor !== amountMinor ||
        normalize(declared.currency) !== currency || normalize(declared.chargeCurrency) !== currency)) {
      return { response: fail("Reported payment amount or currency does not match. Reconcile it before confirming.") };
    }

    const reference = declared?.paystackReference ?? `manual-${randomBytes(8).toString("hex")}`;
    if (!declared) {
      await tx.payment.create({
        data: {
          userId, ...where, status: "PENDING", provider: "manual",
          currency, chargeCurrency: currency, amountMinor,
          ngnAmountMinor: currency === "NGN" ? amountMinor : 0,
          fxRate: "1.000000", fxRateSource: "manual", fxRateAt: new Date(),
          paystackReference: reference, channel: method,
        },
      });
    }
    const recorded = await recordLocked(tx, {
      reference, amount: amountMinor, currency, channel: method,
      paidAt: null, gatewayResponse: "Marked as received by the owner",
    }, "manual");
    if (recorded.result !== "recorded") {
      // Roll back a newly created record if the invariant unexpectedly fails.
      throw new Error(`Could not record manual payment (${recorded.result})`);
    }
    return { response: { ok: true }, notice: recorded.notice };
  });
  scheduleNotice(out.notice);
  return out.response;
}

/** Only a successful, independently verified gateway transaction can fulfil a payment. */
export async function confirmPaymentByReference(
  reference: string,
  expectedProvider?: "flutterwave" | "paystack",
): Promise<RecordResult | "pending"> {
  const pay = await db.payment.findUnique({
    where: { paystackReference: reference },
    select: { provider: true, status: true },
  });
  if (!pay) return "unknown";
  if (expectedProvider && pay.provider !== expectedProvider) return "mismatch";
  if (pay.provider !== "flutterwave" && pay.provider !== "paystack") return "pending";
  if (pay.status === "SUCCESS") return "already";

  if (pay.provider === "flutterwave") {
    const v = await verifyFlutterwaveByRef(reference);
    if (!v || v.status !== "successful") return "pending";
    if (v.tx_ref !== reference) return "mismatch";
    return recordPaymentSuccess({
      reference,
      amount: toMinor(Number(v.amount), normalize(v.currency)),
      currency: normalize(v.currency),
      channel: v.payment_type ?? null,
      paidAt: v.created_at ?? null,
      gatewayResponse: v.processor_response ?? null,
    }, "flutterwave");
  }
  const v = await verifyTransaction(reference);
  if (v.status !== "success") return "pending";
  if (v.reference !== reference) return "mismatch";
  return recordPaymentSuccess({
    reference,
    amount: v.amount,
    currency: v.currency,
    channel: v.channel,
    paidAt: v.paid_at,
    gatewayResponse: v.gateway_response,
  }, "paystack");
}
