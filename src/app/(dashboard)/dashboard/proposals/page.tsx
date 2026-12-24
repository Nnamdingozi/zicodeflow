
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatMoney } from "@/lib/money";

export const instant = false;

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default async function ProposalsPage() {
  const user = await requireUser();

  const proposals = await db.proposal.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      status: true,
      currency: true,
      totalMinor: true,
      createdAt: true,
      client: {
        select: { name: true },
      },
    },
  });

  return (
    <main className="space-y-8">
      <div>
        <p className="text-sm font-medium text-primary">Workspace</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Proposals
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create, manage and track proposals sent to your clients.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="font-semibold">All proposals</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your recently created proposals.
            </p>
          </div>

          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {proposals.length}{" "}
            {proposals.length === 1 ? "proposal" : "proposals"}
          </span>
        </div>

        {proposals.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <h3 className="font-medium">No proposals yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Proposals created from client submissions will appear here.
            </p>
            <Link
              href="/dashboard/submissions"
              className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              View submissions
            </Link>
          </div>
        ) : (
          <div className="divide-y">
            {proposals.map((proposal) => (
              <Link
                key={proposal.id}
                href={`/dashboard/proposals/${proposal.id}`}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium">{proposal.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {proposal.client.name} ·{" "}
                    {proposal.totalMinor > 0
                      ? formatMoney(proposal.totalMinor, proposal.currency)
                      : "No fee set"}
                    {" · "}
                    {formatDate(proposal.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium">
                    {proposal.status}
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
