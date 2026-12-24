
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ensureProfile } from "@/server/services/profile";
import { CopyLinkButton } from "@/components/copy-link-button";

export const instant = false;

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default async function SubmissionsPage() {
  const user = await requireUser();

  const [owner, submissions] = await Promise.all([
    ensureProfile(user.id),
    db.onboardingSubmission.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        company: true,
        currency: true,
        status: true,
        createdAt: true,
        proposal: {
          select: { id: true },
        },
      },
    }),
  ]);

  const formLink = owner?.slug
    ? `${process.env.APP_URL ?? ""}/onboarding?u=${owner.slug}`
    : null;

  return (
    <main className="space-y-8">
      {/* Page heading */}
      <div>
        <p className="text-sm font-medium text-primary">Workspace</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Onboarding submissions
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage prospective clients and review their project information.
        </p>
      </div>

      {/* Shareable onboarding link */}
      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">Your onboarding form</h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                Share with clients
              </span>
            </div>

            <p className="mt-2 text-sm text-muted-foreground">
              Share this link with prospective clients so they can submit
              their project details and requirements.
            </p>

            {formLink ? (
              <a
                href={formLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 block break-all text-sm font-medium text-primary underline underline-offset-4"
              >
                {formLink}
              </a>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Your onboarding link is not available yet. Please check your
                business profile setup.
              </p>
            )}
          </div>

          {formLink && <CopyLinkButton url={formLink} />}
        </div>
      </section>

      {/* Submissions list */}
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="font-semibold">All submissions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review and manage information received from clients.
            </p>
          </div>

          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {submissions.length}{" "}
            {submissions.length === 1 ? "submission" : "submissions"}
          </span>
        </div>

        {submissions.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <h3 className="font-medium">No submissions yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Once a prospective client completes your onboarding form,
              their submission will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {submissions.map((submission) => (
              <Link
                key={submission.id}
                href={`/dashboard/submissions/${submission.id}`}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium">{submission.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {submission.company || "Individual client"} ·{" "}
                    {submission.currency} ·{" "}
                    {formatDate(submission.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium">
                    {submission.proposal
                      ? "Proposal created"
                      : submission.status}
                  </span>

                  <span className="text-sm font-medium text-primary">
                    View details →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
