// import { timingSafeEqual } from "node:crypto";
// import { confirmPaymentByReference } from "@/server/services/payments";

// function safeEqual(a: string, b: string) {
//   const x = Buffer.from(a);
//   const y = Buffer.from(b);
//   return x.length === y.length && timingSafeEqual(x, y);
// }

// export async function POST(req: Request) {
//   const secretHash = process.env.FLUTTERWAVE_SECRET_HASH;
//   const sent = req.headers.get("verif-hash");
//   if (!secretHash || !sent || !safeEqual(sent, secretHash)) {
//     return new Response("Invalid signature", { status: 401 });
//   }

//   let event: { event?: string; data?: Record<string, unknown> };
//   try {
//     event = JSON.parse(await req.text());
//   } catch {
//     return new Response("Bad JSON", { status: 400 });
//   }

//   if (event.event === "charge.completed" && event.data?.status === "successful" && event.data.tx_ref) {
//     // Never trust the webhook body alone: confirm with Flutterwave before recording.
//     const result = await confirmPaymentByReference(String(event.data.tx_ref));
//     console.log("Flutterwave webhook charge.completed:", event.data.tx_ref, result);
//   }

//   return new Response("ok", { status: 200 });
// }


import { timingSafeEqual } from "node:crypto";
import { confirmPaymentByReference } from "@/server/services/payments";

export const runtime = "nodejs";

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function POST(req: Request) {
  const secretHash = process.env.FLUTTERWAVE_SECRET_HASH;
  const sent = req.headers.get("verif-hash");
  if (!secretHash || !sent || !safeEqual(sent, secretHash)) {
    return new Response("Invalid signature", { status: 401 });
  }
  let event: { event?: string; data?: Record<string, unknown> };
  try {
    const parsed = JSON.parse(await req.text());
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    event = parsed;
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  if (event.event === "charge.completed" && event.data?.status === "successful") {
    const reference = event.data.tx_ref;
    if (typeof reference !== "string" || !reference.trim()) {
      return new Response("Missing reference", { status: 400 });
    }
    try {
      const result = await confirmPaymentByReference(reference, "flutterwave");
      console.log("Flutterwave charge.completed:", reference, result);
      if (result === "pending") return new Response("Verification pending", { status: 503 });
      if (result === "mismatch") console.error("Flutterwave payment requires reconciliation:", reference);
      // Unknown references may belong to other merchant activity. Do not fulfil them.
    } catch (e) {
      console.error("Flutterwave webhook processing failed", e);
      return new Response("Retry later", { status: 503 });
    }
  }
  return new Response("ok", { status: 200 });
}
