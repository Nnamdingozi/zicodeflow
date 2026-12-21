"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { sendInvoiceEmail, sendProposalEmail } from "@/server/services/send-client";

export type SendState = { ok?: boolean; message?: string };

export async function emailProposal(_prev: SendState, formData: FormData): Promise<SendState> {
  const user = await requireUser();
  const id = String(formData.get("proposalId") ?? "");
  const res = await sendProposalEmail(user.id, id);
  revalidatePath(`/dashboard/proposals/${id}`);
  return res.ok ? { ok: true, message: `Emailed to ${res.to}.` } : { ok: false, message: res.error };
}

export async function emailInvoice(_prev: SendState, formData: FormData): Promise<SendState> {
  const user = await requireUser();
  const id = String(formData.get("invoiceId") ?? "");
  const res = await sendInvoiceEmail(user.id, id);
  revalidatePath("/dashboard");
  return res.ok ? { ok: true, message: `Emailed to ${res.to}.` } : { ok: false, message: res.error };
}