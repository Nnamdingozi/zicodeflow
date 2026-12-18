import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { createProposalFromSubmission } from "@/server/actions/proposals";

export const instant = false;

const LABELS: Record<string, string> = {
  projectType: "Project type",
  goals: "Goals",
  pages: "Pages",
  features: "Features",
  otherFeatures: "Other requests",
  productCount: "Store products",
  squarespacePlan: "Squarespace plan",
  brandReady: "Branding",
  contentReady: "Content",
  inspiration: "Inspiration",
  notes: "Notes",
};

function show(v: unknown): string {
  if (Array.isArray(v)) return v.length ? v.join(", ") : "-";
  if (v === null || v === undefined || v === "") return "-";
  return String(v);
}

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const s = await db.onboardingSubmission.findFirst({
    where: { id, userId: user.id },
    include: { proposal: { select: { id: true } } },
  });
  if (!s) notFound();

  const answers = (s.answers ?? {}) as unknown as Record<string, unknown>;
  const rows: [string, string][] = [
    ["Name", s.name],
    ["Email", s.email],
    ["Company", show(s.company)],
    ["Country", show(s.country)],
    ["Currency", s.currency],
    ["Current website", show(s.websiteUrl)],
    ["Launch deadline", show(s.timeline)],
    ...Object.keys(LABELS).map((k): [string, string] => [LABELS[k], show(answers[k])]),
  ];

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/dashboard" className="text-sm text-gray-500 hover:underline">
        Back to dashboard
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">{s.name}</h1>
      <p className="text-sm text-gray-500">
        Submitted {s.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
      </p>

      <dl className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[11rem_1fr]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-gray-500">{label}</dt>
            <dd className="whitespace-pre-line break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8">
        {s.proposal ? (
          <Link
            href={`/dashboard/proposals/${s.proposal.id}`}
            className="inline-block rounded-md border px-4 py-2 text-sm hover:bg-gray-50"
          >
            Open proposal
          </Link>
        ) : (
          <form action={createProposalFromSubmission}>
            <input type="hidden" name="submissionId" value={s.id} />
            <button className="rounded-md bg-black px-4 py-2 text-sm text-white">
              Create proposal
            </button>
          </form>
        )}
      </div>
    </main>
  );
}