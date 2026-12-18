import { recordPaymentSuccess } from "@/server/services/payments";
import { verifyLegacySignature, verifyPaystackSignature } from "@/lib/paystack-signature";

export const runtime = "nodejs";

export async function POST(req: Request) {
  // The signature covers the exact bytes Paystack sent, so read the raw body before any JSON parsing.
  const raw = Buffer.from(await req.arrayBuffer());

  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET; // whsec_... (optional until you generate one)
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const newHeader = req.headers.get("paystack-signature");
  const oldHeader = req.headers.get("x-paystack-signature");

  let valid = false;
  if (webhookSecret && newHeader) {
    valid = verifyPaystackSignature(raw, newHeader, [webhookSecret]) !== null;
  } else if (secretKey && oldHeader) {
    valid = verifyLegacySignature(raw, oldHeader, secretKey);
  }
  if (!valid) return new Response("Invalid signature", { status: 401 });

  let event: { event?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.status === "success") {
    const d = event.data;
    const result = await recordPaymentSuccess({
      reference: String(d.reference),
      amount: Number(d.amount),
      currency: String(d.currency),
      channel: d.channel ? String(d.channel) : null,
      paidAt: d.paid_at ? String(d.paid_at) : null,
      gatewayResponse: d.gateway_response ? String(d.gateway_response) : null,
    });
    console.log("Paystack webhook charge.success:", d.reference, result);
  }

  // Errors above throw (500), so Paystack retries. Everything else gets a quick 200.
  return new Response("ok", { status: 200 });
}