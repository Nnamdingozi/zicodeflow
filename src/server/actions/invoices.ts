// "use server";

// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { requireUser } from "@/lib/session";
// import { newToken } from "@/lib/tokens";
// import { splitDeposit } from "@/lib/money";
// import { DEFAULT_DUE_DAYS, INVOICE_PREFIX } from "@/lib/invoice";

// function isUniqueViolation(e: unknown) {
//   return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
// }

// /** Creates the final-payment invoice (the remaining balance) once the deposit has been paid. */
// export async function createBalanceInvoice(formData: FormData) {
//   const user = await requireUser();
//   const proposalId = String(formData.get("proposalId") ?? "");

//   const p = await db.proposal.findFirst({
//     where: { id: proposalId, userId: user.id },
//     include: {
//       payments: { where: { kind: "DEPOSIT", status: "SUCCESS" }, select: { id: true }, take: 1 },
//       invoices: { where: { kind: "BALANCE", status: { not: "VOID" } }, select: { id: true }, take: 1 },
//     },
//   });
//   if (!p || p.status !== "ACCEPTED") return;
//   if (p.payments.length === 0 || p.invoices.length > 0) return;

//   const { balance } = splitDeposit(p.totalMinor, p.depositPercent);
//   if (balance <= 0) return;

//   const now = new Date();
//   const dueDate =
//     DEFAULT_DUE_DAYS > 0 ? new Date(now.getTime() + DEFAULT_DUE_DAYS * 24 * 60 * 60 * 1000) : null;
//   const existing = await db.invoice.count({ where: { userId: user.id } });

//   for (let attempt = 0; attempt < 5; attempt++) {
//     const number = `${INVOICE_PREFIX}-${String(existing + 1 + attempt).padStart(4, "0")}`;
//     try {
//       await db.invoice.create({
//         data: {
//           userId: user.id,
//           clientId: p.clientId,
//           proposalId: p.id,
//           number,
//           token: newToken(),
//           kind: "BALANCE",
//           status: "SENT",
//           currency: p.currency,
//           amountMinor: balance,
//           dueDate,
//           sentAt: now,
//         },
//       });
//       break;
//     } catch (e) {
//       // Another invoice took this number: try the next one.
//       if (!isUniqueViolation(e) || attempt === 4) throw e;
//     }
//   }

//   revalidatePath(`/dashboard/proposals/${p.id}`);
//   revalidatePath("/dashboard");
// }

// /** Cancels an unpaid invoice (for example a wrong amount). Request a new one afterwards. */
// export async function voidInvoice(formData: FormData) {
//   const user = await requireUser();
//   const invoiceId = String(formData.get("invoiceId") ?? "");

//   const inv = await db.invoice.findFirst({ where: { id: invoiceId, userId: user.id } });
//   if (!inv || inv.status === "PAID" || inv.status === "VOID") return;

//   await db.$transaction([
//     db.invoice.update({ where: { id: inv.id }, data: { status: "VOID" } }),
//     db.payment.updateMany({
//       where: { invoiceId: inv.id, status: "PENDING" },
//       data: { status: "ABANDONED" },
//     }),
//   ]);

//   revalidatePath(`/dashboard/proposals/${inv.proposalId}`);
//   revalidatePath("/dashboard");
// }

"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { newToken } from "@/lib/tokens";
import { splitDeposit } from "@/lib/money";
import { DEFAULT_DUE_DAYS, INVOICE_PREFIX } from "@/lib/invoice";
import { withProposalPaymentLock } from "@/server/services/payments";

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

/** Only final-balance invoices; the proposal collects the initial deposit. */
export async function createBalanceInvoice(formData: FormData) {
  const user = await requireUser();
  const proposalId = String(formData.get("proposalId") ?? "");
  const owned = await db.proposal.findFirst({
    where: { id: proposalId, userId: user.id },
    select: { id: true },
  });
  if (!owned) return;

  // Different proposals may concurrently choose the same invoice number.
  // PostgreSQL aborts a transaction on a unique violation, so retry outside it.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await withProposalPaymentLock(proposalId, async (tx) => {
        const p = await tx.proposal.findFirst({
          where: { id: proposalId, userId: user.id },
          include: {
            payments: { where: { kind: "DEPOSIT", status: "SUCCESS" }, select: { id: true }, take: 1 },
            invoices: { where: { kind: "BALANCE", status: { not: "VOID" } }, select: { id: true }, take: 1 },
          },
        });
        if (!p || p.status !== "ACCEPTED" || !p.payments.length || p.invoices.length) return;
        const { balance } = splitDeposit(p.totalMinor, p.depositPercent);
        if (balance <= 0) return;

        const now = new Date();
        const dueDate = DEFAULT_DUE_DAYS > 0
          ? new Date(now.getTime() + DEFAULT_DUE_DAYS * 24 * 60 * 60 * 1000)
          : null;
        const existing = await tx.invoice.count({ where: { userId: user.id } });
        const number = `${INVOICE_PREFIX}-${String(existing + 1 + attempt).padStart(4, "0")}`;

        await tx.invoice.create({
          data: {
            userId: user.id, clientId: p.clientId, proposalId: p.id,
            number, token: newToken(), kind: "BALANCE", status: "SENT",
            currency: p.currency, amountMinor: balance, dueDate, sentAt: now,
          },
        });
      });
      break;
    } catch (e) {
      if (!isUniqueViolation(e) || attempt === 4) throw e;
    }
  }

  revalidatePath(`/dashboard/proposals/${proposalId}`);
  revalidatePath("/dashboard");
}

/** Void only an unpaid invoice. A confirmed invoice cannot be cancelled. */
export async function voidInvoice(formData: FormData) {
  const user = await requireUser();
  const invoiceId = String(formData.get("invoiceId") ?? "");
  const target = await db.invoice.findFirst({
    where: { id: invoiceId, userId: user.id },
    select: { proposalId: true },
  });
  if (!target) return;

  await withProposalPaymentLock(target.proposalId, async (tx) => {
    const inv = await tx.invoice.findFirst({ where: { id: invoiceId, userId: user.id } });
    if (!inv || inv.status === "PAID" || inv.status === "VOID") return;
    if (await tx.payment.findFirst({
      where: { invoiceId: inv.id, status: "SUCCESS" },
      select: { id: true },
    })) return;
    await tx.invoice.update({ where: { id: inv.id }, data: { status: "VOID" } });
    await tx.payment.updateMany({
      where: { invoiceId: inv.id, status: "PENDING", provider: { not: "manual" } },
      data: { status: "ABANDONED" },
    });
  });

  revalidatePath(`/dashboard/proposals/${target.proposalId}`);
  revalidatePath("/dashboard");
}
