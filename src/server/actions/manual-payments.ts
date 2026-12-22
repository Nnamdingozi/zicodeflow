"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { recordManualPayment } from "@/server/services/manual-payments";
import type { SendState } from "@/server/actions/send-client";

export async function markPaymentReceived(_prev: SendState, formData: FormData): Promise<SendState> {
  const user = await requireUser();
  const proposalId = String(formData.get("proposalId") ?? "");
  const invoiceId = String(formData.get("invoiceId") ?? "");
  const method = String(formData.get("method") ?? "Other");

  const res = await recordManualPayment(
    user.id,
    invoiceId ? { invoiceId } : { proposalId },
    method,
  );

  revalidatePath(`/dashboard/proposals/${proposalId}`);
  revalidatePath("/dashboard");
  return res.ok ? { ok: true, message: "Marked as received." } : { ok: false, message: res.error };
}