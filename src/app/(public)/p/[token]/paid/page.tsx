import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { confirmPaymentByReference } from "@/server/services/payments";

export const instant = false;

export const metadata = { robots: { index: false, follow: false } };

export default async function PaidReturnPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ reference?: string; trxref?: string; tx_ref?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const reference = sp.reference || sp.trxref || sp.tx_ref || "";

  if (reference) {
    // Only act on a reference that belongs to this proposal.
    const pay = await db.payment.findUnique({
      where: { paystackReference: reference },
      select: { proposal: { select: { token: true } } },
    });
    if (pay && pay.proposal.token === token) {
      try {
        await confirmPaymentByReference(reference);
      } catch (e) {
        console.error("Payment verification failed:", e);
      }
    }
  }

  redirect(`/p/${token}/accepted`);
}