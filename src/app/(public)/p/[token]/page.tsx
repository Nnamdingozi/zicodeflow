
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { formatMoney, splitDeposit } from "@/lib/money";
import { contactEmails } from "@/lib/contact";
import { ProposalView } from "@/components/proposal/proposal-view";
import type { ProposalContent } from "@/lib/proposal/content";
import { chargedInNaira } from "@/lib/payment-provider";
import { PublicHeader } from "@/components/public-header";

export const instant = false;

export const metadata = {
  title: "Proposal",
  robots: { index: false, follow: false },
};

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-gray-50 p-5 text-sm text-gray-700">
      {children}
    </div>
  );
}

export default async function PublicProposalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const p = await db.proposal.findUnique({
    where: { token },
    include: {
      items: { orderBy: { position: "asc" } },
      client: true,
      user: {
        select: {
          email: true,
          publicEmail: true,
          secondaryEmail: true,
          businessName: true,
          name: true,
        },
      },
    },
  });

  if (!p) notFound();

  if (p.status === "DRAFT") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-2 p-6 text-center">
        <h1 className="text-xl font-semibold">
          This proposal isn&apos;t available yet
        </h1>
        <p className="text-gray-600">
          Please check back soon, or contact the sender.
        </p>
      </main>
    );
  }

  // Mark as viewed on the client's first visit
  // (not when you preview your own link while signed in).
  if (p.status === "SENT") {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (session?.user.id !== p.userId) {
      await db.proposal.updateMany({
        where: { id: p.id, status: "SENT" },
        data: { status: "VIEWED", viewedAt: new Date() },
      });
    }
  }

  const expired = p.validUntil !== null && p.validUntil < new Date();
  const open = (p.status === "SENT" || p.status === "VIEWED") && !expired;
  const { deposit } = splitDeposit(p.totalMinor, p.depositPercent);
  const contact = p.user.businessName || p.user.name;
  const emails = contactEmails(p.user);

  let actions: React.ReactNode;

  if (open) {
    actions = (
      <div className="rounded-lg border p-5">
        <h2 className="text-lg font-semibold">
          Ready to move forward?
        </h2>

        <p className="mt-1 text-sm text-gray-600">
          Accepting reserves your spot. Next you will pay the{" "}
          {p.depositPercent}% deposit ({formatMoney(deposit, p.currency)}).
        </p>

        {p.currency !== "NGN" && chargedInNaira(p.currency) && (
          <p className="mt-1 text-xs text-gray-500">
            Payments are processed in Nigerian naira at the current exchange
            rate. The checkout shows the exact naira amount before you confirm.
          </p>
        )}

        {p.currency !== "NGN" && !chargedInNaira(p.currency) && (
          <p className="mt-1 text-xs text-gray-500">
            You will pay in {p.currency}. If your card is in a different
            currency, your bank may apply its own conversion.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <form method="post" action={`/p/${token}/accept`}>
            <button className="rounded-md bg-black px-5 py-3 text-white">
              Accept proposal
            </button>
          </form>

          <Link
            href={`/p/${token}/decline`}
            className="rounded-md border px-5 py-3 hover:bg-gray-50"
          >
            Decline
          </Link>
        </div>
      </div>
    );
  } else if (p.status === "ACCEPTED") {
    actions = (
      <Banner>
        You accepted this proposal.{" "}
        <Link href={`/p/${token}/accepted`} className="underline">
          View payment details
        </Link>
      </Banner>
    );
  } else if (p.status === "DECLINED") {
    actions = (
      <Banner>
        This proposal was declined. Thank you for letting us know.
      </Banner>
    );
  } else {
    actions = (
      <Banner>
        This proposal has expired. Please contact {contact} at{" "}
        {emails.join(" or ")} for an updated quote.
      </Banner>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10 text-gray-900">
     <PublicHeader className="max-w-2xl" />

      <ProposalView
        actions={actions}
        data={{
          title: p.title,
          clientName: p.client.name,
          currency: p.currency,
          depositPercent: p.depositPercent,
          validUntil: p.validUntil,
          createdAt: p.createdAt,
          totalMinor: p.totalMinor,
          items: p.items.map((it) => ({
            id: it.id,
            description: it.description,
            quantity: it.quantity,
            unitMinor: it.unitMinor,
          })),
          content: p.content as unknown as ProposalContent,
          contact: { name: contact, emails },
        }}
      />
     </main>
  );
}
