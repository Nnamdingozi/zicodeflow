import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatMoney } from "@/lib/money";
import { invoiceDisplayStatus } from "@/lib/invoice";
import { SignOutButton } from "@/components/sign-out-button";
import { ensureProfile } from "@/server/services/profile";
import { RemindersPreview } from "@/components/reminders-preview";

export const instant = false;

const date = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function DashboardPage() {
  const user = await requireUser();

  const [owner, submissions, proposals, invoices] = await Promise.all([
    ensureProfile(user.id),
    db.onboardingSubmission.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        company: true,
        currency: true,
        status: true,
        createdAt: true,
        proposal: { select: { id: true } },
      },
    }),
    db.proposal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        status: true,
        currency: true,
        totalMinor: true,
        client: { select: { name: true } },
      },
    }),
    db.invoice.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        number: true,
        status: true,
        currency: true,
        amountMinor: true,
        dueDate: true,
        proposalId: true,
        client: { select: { name: true } },
      },
    }),
  ]);

  const formLink = owner?.slug ? `${process.env.APP_URL ?? ""}/onboarding?u=${owner.slug}` : null;

  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/settings/payments"
            className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-100"
          >
            Payment settings
          </Link>
          <SignOutButton />
        </div>
      </div>
      <p className="mt-1 text-sm text-gray-500">Signed in as {user.email}</p>

      {formLink && (
        <div className="mt-6 rounded-lg border p-4 text-sm">
          <p className="font-medium">Your onboarding link</p>
          <p className="mt-1 break-all text-gray-600">{formLink}</p>
        </div>
      )}

<div className="mt-6 rounded-lg border p-4 text-sm">
        <p className="font-medium">Automatic reminders</p>
        <p className="mt-1 text-xs text-gray-500">
          Sent to clients once a day around 9 am for unopened proposals, unpaid deposits and unpaid
          invoices. Preview what is due before it goes out.
        </p>
        <RemindersPreview />
      </div>

      <h2 className="mt-10 text-lg font-semibold">Onboarding submissions</h2>
      {submissions.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">No submissions yet.</p>
      ) : (
        <ul className="mt-3 divide-y rounded-lg border">
          {submissions.map((s) => (
            <li key={s.id}>
              <Link
                href={`/dashboard/submissions/${s.id}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-sm text-gray-500">
                    {s.company ? `${s.company} · ` : ""}
                    {s.currency} · {date(s.createdAt)}
                  </p>
                </div>
                <span className="rounded-full border px-2 py-0.5 text-xs">
                  {s.proposal ? "Proposal created" : s.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-lg font-semibold">Proposals</h2>
      {proposals.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">No proposals yet. Open a submission to create one.</p>
      ) : (
        <ul className="mt-3 divide-y rounded-lg border">
          {proposals.map((p) => (
            <li key={p.id}>
              <Link
                href={`/dashboard/proposals/${p.id}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium">{p.title}</p>
                  <p className="text-sm text-gray-500">
                    {p.client.name} ·{" "}
                    {p.totalMinor > 0 ? formatMoney(p.totalMinor, p.currency) : "No fee set"}
                  </p>
                </div>
                <span className="rounded-full border px-2 py-0.5 text-xs">{p.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-lg font-semibold">Invoices</h2>
      {invoices.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">
          No invoices yet. Open a proposal whose deposit is paid to request the final payment.
        </p>
      ) : (
        <ul className="mt-3 divide-y rounded-lg border">
          {invoices.map((i) => (
            <li key={i.id}>
              <Link
                href={`/dashboard/proposals/${i.proposalId}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium">
                    {i.number} · {formatMoney(i.amountMinor, i.currency)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {i.client.name}
                    {i.dueDate && i.status !== "PAID" ? ` · due ${date(i.dueDate)}` : ""}
                  </p>
                </div>
                <span className="rounded-full border px-2 py-0.5 text-xs">
                  {invoiceDisplayStatus(i.status, i.dueDate)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}