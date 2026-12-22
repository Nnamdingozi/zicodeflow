import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { formatMoney, splitDeposit } from "@/lib/money";
import { contactEmails } from "@/lib/contact";
import {
  chargedInNaira,
  providerFor,
  providerName,
} from "@/lib/payment-provider";
import { ManualPaymentOptions } from "@/components/manual-payment-options";

export const instant = false;

export const metadata = {
  title: "Proposal accepted",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AcceptedPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;

  const p = await db.proposal.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          email: true,
          publicEmail: true,
          secondaryEmail: true,
          businessName: true,
          name: true,
          bankInstructions: true,
          cryptoWallets: true,
        },
      },
      payments: {
        where: {
          kind: "DEPOSIT",
          status: "SUCCESS",
        },
        orderBy: {
          paidAt: "desc",
        },
        take: 1,
      },
    },
  });

  if (!p) {
    notFound();
  }

  if (p.status !== "ACCEPTED") {
    redirect(`/p/${token}`);
  }

  const { deposit, balance } = splitDeposit(
    p.totalMinor,
    p.depositPercent,
  );

  const paid = p.payments[0];

  const contact = p.user.businessName || p.user.name;

  const emails = contactEmails(p.user);

  const naira = chargedInNaira(p.currency);

  return (
    <main className="mx-auto max-w-lg p-6 pb-16">
      {/* Page heading */}
      <h1 className="mt-10 text-3xl font-semibold">
        {paid ? "Deposit received" : "Proposal accepted"}
      </h1>

      <p className="mt-2 text-gray-600">
        {paid
          ? `Thank you! ${contact} will be in touch shortly to start onboarding.`
          : `Thank you! ${contact} has been notified. One more step: your deposit secures your spot.`}
      </p>

      {/* Deposit payment status */}
      {paid ? (
        <div className="mt-8 rounded-lg border border-green-200 bg-green-50 p-5">
          <p className="text-xs uppercase tracking-wide text-green-800">
            Paid ({p.depositPercent}% deposit)
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {formatMoney(paid.amountMinor, paid.currency)}
          </p>

          {paid.chargeCurrency === "NGN" &&
            paid.currency !== "NGN" && (
              <p className="mt-1 text-sm text-gray-700">
                Charged as{" "}
                {formatMoney(paid.ngnAmountMinor, "NGN")}{" "}
                through {providerName(paid.provider)}.
              </p>
            )}

          <p className="mt-3 text-sm text-gray-700">
            The remaining {formatMoney(balance, p.currency)}{" "}
            is due when you are happy with your website.
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-lg border p-5">
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Deposit due now ({p.depositPercent}%)
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {formatMoney(deposit, p.currency)}
          </p>

          {/* Payment error */}
          {error && (
            <p className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
              We couldn&apos;t start the payment just now.
              Please try again in a moment, or contact{" "}
              {emails.join(" or ")}.
            </p>
          )}

          {/* Development-only error details */}
          {process.env.NODE_ENV !== "production" &&
            error &&
            error !== "1" && (
              <p className="mt-2 break-words rounded-md bg-yellow-50 p-3 text-xs text-gray-700">
                Debug (local only): {error}
              </p>
            )}

          {/* Online payment form */}
          <form
            method="post"
            action={`/p/${token}/pay`}
            className="mt-4"
          >
            <button
              type="submit"
              className="rounded-md bg-black px-5 py-3 text-white"
            >
              Pay deposit securely
            </button>
          </form>

          {/* Payment provider information */}
          <p className="mt-3 text-xs text-gray-500">
            You will be taken to{" "}
            {providerName(providerFor(p.currency))}&apos;s
            secure checkout. Card payments (including virtual
            cards) and the other options offered there appear
            on that page.

            {p.currency !== "NGN" &&
              naira &&
              " Payments are processed in Nigerian naira at the current exchange rate, and the checkout shows the exact naira amount before you confirm."}

            {p.currency !== "NGN" &&
              !naira &&
              ` You will pay in ${p.currency}. If your card is in a different currency, your bank may apply its own conversion.`}
          </p>
        </div>
      )}

      {/* Manual payment options */}
      {!paid && (
        <ManualPaymentOptions
          currency={p.currency}
          amountText={formatMoney(deposit, p.currency)}
          reference={p.title}
          bankInstructions={p.user.bankInstructions}
          cryptoWallets={p.user.cryptoWallets}
          contactEmails={emails}
        />
      )}

      {/* Exchange rate attribution */}
      {!paid && p.currency !== "NGN" && naira && (
        <p className="mt-4 text-xs text-gray-500">
          Exchange rates by{" "}
          <a
            href="https://www.exchangerate-api.com"
            className="underline"
          >
            Exchange Rate API
          </a>
          .
        </p>
      )}

      {/* Back to proposal */}
      <Link
        href={`/p/${token}`}
        className="mt-6 inline-block text-sm text-gray-500 hover:underline"
      >
        Back to the proposal
      </Link>
    </main>
  );
}