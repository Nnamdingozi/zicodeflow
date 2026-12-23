"use server";

import { declareManualPayment } from "@/server/services/declare-payment";

export type DeclareState = { ok?: boolean; message?: string };

/** The client's "I've sent the payment" button. */
export async function declarePayment(_prev: DeclareState, formData: FormData): Promise<DeclareState> {
  const res = await declareManualPayment({
    token: String(formData.get("token") ?? ""),
    target: formData.get("target") === "invoice" ? "invoice" : "proposal",
    method: String(formData.get("method") ?? ""),
    note: String(formData.get("note") ?? "").trim().slice(0, 300),
  });
  return res.ok ? { ok: true, message: res.message } : { ok: false, message: res.error };
}