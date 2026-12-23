// import "server-only";
// import { randomBytes } from "node:crypto";
// import { db } from "@/lib/db";
// import { splitDeposit } from "@/lib/money";
// import { MANUAL_METHODS } from "@/lib/crypto-wallets";
// import { recordPaymentSuccess } from "@/server/services/payments";

// type Result = { ok: true } | { ok: false; error: string };

// const fail = (error: string): Result => ({ ok: false, error });

// /** Records a payment the owner confirmed by hand (bank transfer or stablecoin), exactly like an online one. */
// export async function recordManualPayment(
//   userId: string,
//   target: { proposalId?: string; invoiceId?: string },
//   method: string,
// ): Promise<Result> {
//   const channel = (MANUAL_METHODS as readonly string[]).includes(method) ? method : "Other";

//   let proposalId: string;
//   let invoiceId: string | null = null;
//   let kind: "DEPOSIT" | "BALANCE";
//   let currency: string;
//   let amountMinor: number;

//   if (target.invoiceId) {
//     const inv = await db.invoice.findFirst({ where: { id: target.invoiceId, userId } });
//     if (!inv) return fail("Invoice not found.");
//     if (inv.status === "PAID") return fail("This invoice is already paid.");
//     if (inv.status !== "SENT" && inv.status !== "OVERDUE") return fail("This invoice can't be marked paid.");
//     proposalId = inv.proposalId;
//     invoiceId = inv.id;
//     kind = "BALANCE";
//     currency = inv.currency;
//     amountMinor = inv.amountMinor;
//   } else if (target.proposalId) {
//     const p = await db.proposal.findFirst({ where: { id: target.proposalId, userId } });
//     if (!p || p.status !== "ACCEPTED") return fail("This proposal has not been accepted.");
//     const paid = await db.payment.findFirst({
//       where: { proposalId: p.id, kind: "DEPOSIT", status: "SUCCESS" },
//       select: { id: true },
//     });
//     if (paid) return fail("The deposit is already paid.");
//     proposalId = p.id;
//     kind = "DEPOSIT";
//     currency = p.currency;
//     amountMinor = splitDeposit(p.totalMinor, p.depositPercent).deposit;
//   } else {
//     return fail("Nothing to mark as paid.");
//   }

//   if (amountMinor <= 0) return fail("The amount is zero.");

//   // If the client already reported paying, confirm that same record; otherwise start a new one.
//   const declared = await db.payment.findFirst({
//     where: { proposalId, kind, invoiceId, status: "PENDING", provider: "manual" },
//     orderBy: { createdAt: "desc" },
//   });

//   // Any other payment still waiting for this item is no longer needed.
//   await db.payment.updateMany({
//     where: {
//       proposalId,
//       kind,
//       invoiceId,
//       status: "PENDING",
//       ...(declared ? { id: { not: declared.id } } : {}),
//     },
//     data: { status: "ABANDONED" },
//   });

//   let reference: string;
//   if (declared) {
//     reference = declared.paystackReference;
//     await db.payment.update({ where: { id: declared.id }, data: { channel } });
//   } else {
//     reference = `manual-${randomBytes(8).toString("hex")}`;
//     await db.payment.create({
//       data: {
//         userId,
//         proposalId,
//         invoiceId,
//         kind,
//         status: "PENDING",
//         provider: "manual",
//         chargeCurrency: currency,
//         currency,
//         amountMinor,
//         ngnAmountMinor: currency === "NGN" ? amountMinor : 0,
//         fxRate: "1.000000",
//         fxRateSource: "manual",
//         fxRateAt: new Date(),
//         paystackReference: reference,
//       },
//     });
//   }

//   const r = await recordPaymentSuccess({
//     reference,
//     amount: amountMinor,
//     currency,
//     channel,
//     paidAt: null,
//     gatewayResponse: "Marked as received by the owner",
//   });
//   if (r !== "recorded") return fail(`Could not record the payment (${r}).`);
//   return { ok: true };
// }


import "server-only";
import { confirmOwnerManualPayment } from "@/server/services/payments";

/** Authenticated owner confirmation; shared lock and recording live in payments.ts. */
export async function recordManualPayment(
  userId: string,
  target: { proposalId?: string; invoiceId?: string },
  method: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    return await confirmOwnerManualPayment(userId, target, method);
  } catch (e) {
    console.error("Manual payment confirmation failed", e);
    return { ok: false, error: "Could not confirm the payment. Refresh and check its status before trying again." };
  }
}
