// "use server";

// import { declareManualPayment } from "@/server/services/declare-payment";

// export type DeclareState = { ok?: boolean; message?: string };

// /** The client's "I've sent the payment" button. */
// export async function declarePayment(_prev: DeclareState, formData: FormData): Promise<DeclareState> {
//   const res = await declareManualPayment({
//     token: String(formData.get("token") ?? ""),
//     target: formData.get("target") === "invoice" ? "invoice" : "proposal",
//     method: String(formData.get("method") ?? ""),
//     note: String(formData.get("note") ?? "").trim().slice(0, 300),
//   });
//   return res.ok ? { ok: true, message: res.message } : { ok: false, message: res.error };
// }


"use server";

import { declareManualPayment } from "@/server/services/declare-payment";

export type DeclareState = {
  ok?: boolean;
  message?: string;
};

/** The client's "I've sent the payment" button. */
export async function declarePayment(
  _prev: DeclareState,
  formData: FormData,
): Promise<DeclareState> {
  const token = String(
    formData.get("token") ?? "",
  ).trim();

  const target = formData.get("target");

  const method = String(
    formData.get("method") ?? "",
  ).trim();

  const note = String(
    formData.get("note") ?? "",
  )
    .trim()
    .slice(0, 300);

  if (!token) {
    return {
      ok: false,
      message: "Invalid payment link.",
    };
  }

  if (target !== "invoice" && target !== "proposal") {
    return {
      ok: false,
      message: "Invalid payment target.",
    };
  }

  if (!method) {
    return {
      ok: false,
      message: "Please select a payment method.",
    };
  }

  const res = await declareManualPayment({
    token,
    target,
    method,
    note,
  });

  return res.ok
    ? {
        ok: true,
        message: res.message,
      }
    : {
        ok: false,
        message: res.error,
      };
}