import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { DECLINE_CATEGORIES } from "@/lib/proposal/decline";
import { submitDecline } from "@/server/actions/proposal-response";

export const instant = false;

export const metadata = { title: "Decline proposal", robots: { index: false, follow: false } };

export default async function DeclinePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  console.log("[DeclinePage] hit", { token });
  
  const p = await db.proposal.findUnique({ where: { token }, include: { client: true } });
  if (!p) notFound();

  if (p.status === "ACCEPTED") redirect(`/p/${token}/accepted`);
  if (p.status === "DECLINED") redirect(`/p/${token}/declined`);
  const expired = p.validUntil !== null && p.validUntil < new Date();
  if (p.status === "DRAFT" || expired) redirect(`/p/${token}`);

  const first = p.client.name.split(" ")[0] || p.client.name;

  return (
    <main className="mx-auto max-w-lg p-6 pb-16">
      <h1 className="mt-8 text-2xl font-semibold">Before you go, {first}</h1>
      <p className="mt-2 text-gray-600">
        It&apos;s completely fine to say no. Your honest answer helps improve future proposals.
      </p>

      <form action={submitDecline} className="mt-6 flex flex-col gap-5">
        <input type="hidden" name="token" value={token} />

        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-1 font-medium">What&apos;s the main reason? *</legend>
          {DECLINE_CATEGORIES.map((c, i) => (
            <label key={c} className="flex items-center gap-2">
              <input type="radio" name="category" value={c} required={i === 0} />
              {c}
            </label>
          ))}
        </fieldset>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Anything you&apos;d like to add?</span>
          <textarea name="reason" rows={4} maxLength={2000} className="rounded-md border p-2" />
        </label>

        <div className="flex items-center gap-4">
          <button className="rounded-md bg-black px-5 py-3 text-white">Submit</button>
          <Link href={`/p/${token}`} className="text-sm text-gray-500 hover:underline">
            Back to the proposal
          </Link>
        </div>
      </form>
    </main>
  );
}