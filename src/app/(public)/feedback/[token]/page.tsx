import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { submitFeedback } from "@/server/actions/feedback";

export const instant = false;

export const metadata = { title: "Share your feedback", robots: { index: false, follow: false } };

const RATINGS = [
  { v: 5, label: "Excellent" },
  { v: 4, label: "Good" },
  { v: 3, label: "Okay" },
  { v: 2, label: "Poor" },
  { v: 1, label: "Very poor" },
];

export default async function FeedbackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const f = await db.feedback.findUnique({
    where: { token },
    include: {
      proposal: { include: { client: true } },
      user: { select: { businessName: true, name: true } },
    },
  });
  if (!f) notFound();

  const business = f.user.businessName || f.user.name;
  const first = f.proposal.client.name.split(" ")[0] || f.proposal.client.name;

  if (f.submittedAt) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 p-6 text-center">
        <h1 className="text-2xl font-semibold">Thank you, {first}!</h1>
        <p className="text-gray-600">
          Your feedback has been sent to {business}. It is genuinely appreciated.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg p-6 pb-16">
      <h1 className="mt-8 text-2xl font-semibold">How did we do, {first}?</h1>
      <p className="mt-2 text-gray-600">
        Thank you for working with {business} on {f.proposal.title}. Your feedback takes about a
        minute and helps improve future projects.
      </p>

      <form action={submitFeedback} className="mt-6 flex flex-col gap-5">
        <input type="hidden" name="token" value={token} />

        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-1 font-medium">How would you rate the project? *</legend>
          <div className="flex flex-wrap gap-3">
            {RATINGS.map((r, i) => (
              <label key={r.v} className="flex items-center gap-2">
                <input type="radio" name="rating" value={r.v} required={i === 0} />
                {r.v} · {r.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Anything you would like to add?</span>
          <textarea name="comment" rows={4} maxLength={3000} className="rounded-md border p-2" />
        </label>

        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="canPublish" className="mt-1" />
          <span>
            You may quote my comment as a testimonial, with my name, on your website or social media.
          </span>
        </label>

        <div>
          <button className="rounded-md bg-black px-5 py-3 text-white">Send feedback</button>
        </div>
      </form>
    </main>
  );
}