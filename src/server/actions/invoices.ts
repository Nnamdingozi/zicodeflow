"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { newToken } from "@/lib/tokens";
import { splitDeposit } from "@/lib/money";
import { DEFAULT_DUE_DAYS, INVOICE_PREFIX } from "@/lib/invoice";

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

/** Creates the final-payment invoice (the remaining balance) once the deposit has been paid. */
export async function createBalanceInvoice(formData: FormData) {
  const user = await requireUser();
  const proposalId = String(formData.get("proposalId") ?? "");

  const p = await db.proposal.findFirst({
    where: { id: proposalId, userId: user.id },
    include: {
      payments: { where: { kind: "DEPOSIT", status: "SUCCESS" }, select: { id: true }, take: 1 },
      invoices: { where: { kind: "BALANCE", status: { not: "VOID" } }, select: { id: true }, take: 1 },
    },
  });
  if (!p || p.status !== "ACCEPTED") return;
  if (p.payments.length === 0 || p.invoices.length > 0) return;

  const { balance } = splitDeposit(p.totalMinor, p.depositPercent);
  if (balance <= 0) return;

  const now = new Date();
  const dueDate =
    DEFAULT_DUE_DAYS > 0 ? new Date(now.getTime() + DEFAULT_DUE_DAYS * 24 * 60 * 60 * 1000) : null;
  const existing = await db.invoice.count({ where: { userId: user.id } });

  for (let attempt = 0; attempt < 5; attempt++) {
    const number = `${INVOICE_PREFIX}-${String(existing + 1 + attempt).padStart(4, "0")}`;
    try {
      await db.invoice.create({
        data: {
          userId: user.id,
          clientId: p.clientId,
          proposalId: p.id,
          number,
          token: newToken(),
          kind: "BALANCE",
          status: "SENT",
          currency: p.currency,
          amountMinor: balance,
          dueDate,
          sentAt: now,
        },
      });
      break;
    } catch (e) {
      // Another invoice took this number: try the next one.
      if (!isUniqueViolation(e) || attempt === 4) throw e;
    }
  }

  revalidatePath(`/dashboard/proposals/${p.id}`);
  revalidatePath("/dashboard");
}

/** Cancels an unpaid invoice (for example a wrong amount). Request a new one afterwards. */
export async function voidInvoice(formData: FormData) {
  const user = await requireUser();
  const invoiceId = String(formData.get("invoiceId") ?? "");

  const inv = await db.invoice.findFirst({ where: { id: invoiceId, userId: user.id } });
  if (!inv || inv.status === "PAID" || inv.status === "VOID") return;

  await db.$transaction([
    db.invoice.update({ where: { id: inv.id }, data: { status: "VOID" } }),
    db.payment.updateMany({
      where: { invoiceId: inv.id, status: "PENDING" },
      data: { status: "ABANDONED" },
    }),
  ]);

  revalidatePath(`/dashboard/proposals/${inv.proposalId}`);
  revalidatePath("/dashboard");
}