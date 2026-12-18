import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifyTransaction } from "@/server/services/paystack";
import { recordPaymentSuccess } from "@/server/services/payments";

export const instant = false;

export const metadata = { robots: { index: false, follow: false } };

export default async function InvoicePaidReturnPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const reference = sp.reference || sp.trxref || "";

  if (reference) {
    // Only act on a reference that belongs to this invoice.
    const pay = await db.payment.findUnique({
      where: { paystackReference: reference },
      select: { invoice: { select: { token: true } } },
    });
    if (pay?.invoice?.token === token) {
      try {
        const v = await verifyTransaction(reference);
        if (v.status === "success") {
          await recordPaymentSuccess({
            reference: v.reference,
            amount: v.amount,
            currency: v.currency,
            channel: v.channel,
            paidAt: v.paid_at,
            gatewayResponse: v.gateway_response,
          });
        }
      } catch (e) {
        console.error("Invoice payment verification failed:", e);
      }
    }
  }

  redirect(`/i/${token}`);
}