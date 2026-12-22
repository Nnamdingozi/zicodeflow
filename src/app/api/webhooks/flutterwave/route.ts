import { timingSafeEqual } from "node:crypto";
import { confirmPaymentByReference } from "@/server/services/payments";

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
    event = JSON.parse(await req.text());
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  if (event.event === "charge.completed" && event.data?.status === "successful" && event.data.tx_ref) {
    // Never trust the webhook body alone: confirm with Flutterwave before recording.
    const result = await confirmPaymentByReference(String(event.data.tx_ref));
    console.log("Flutterwave webhook charge.completed:", event.data.tx_ref, result);
  }

  return new Response("ok", { status: 200 });
}