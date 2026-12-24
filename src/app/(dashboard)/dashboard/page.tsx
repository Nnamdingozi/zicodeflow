// import Link from "next/link";
// import { db } from "@/lib/db";
// import { requireUser } from "@/lib/session";
// import { formatMoney } from "@/lib/money";
// import { invoiceDisplayStatus } from "@/lib/invoice";
// import { SignOutButton } from "@/components/sign-out-button";
// import { ensureProfile } from "@/server/services/profile";
// import { RemindersPreview } from "@/components/reminders-preview";

// export const instant = false;

// const date = (d: Date) =>
//   d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// export default async function DashboardPage() {
//   const user = await requireUser();

//   const [owner, submissions, proposals, invoices] = await Promise.all([
//     ensureProfile(user.id),
//     db.onboardingSubmission.findMany({
//       where: { userId: user.id },
//       orderBy: { createdAt: "desc" },
//       take: 50,
//       select: {
//         id: true,
//         name: true,
//         company: true,
//         currency: true,
//         status: true,
//         createdAt: true,
//         proposal: { select: { id: true } },
//       },
//     }),
//     db.proposal.findMany({
//       where: { userId: user.id },
//       orderBy: { createdAt: "desc" },
//       take: 50,
//       select: {
//         id: true,
//         title: true,
//         status: true,
//         currency: true,
//         totalMinor: true,
//         client: { select: { name: true } },
//       },
//     }),
//     db.invoice.findMany({
//       where: { userId: user.id },
//       orderBy: { createdAt: "desc" },
//       take: 50,
//       select: {
//         id: true,
//         number: true,
//         status: true,
//         currency: true,
//         amountMinor: true,
//         dueDate: true,
//         proposalId: true,
//         client: { select: { name: true } },
//       },
//     }),
//   ]);

//   const formLink = owner?.slug ? `${process.env.APP_URL ?? ""}/onboarding?u=${owner.slug}` : null;

//   return (
//     <main className="mx-auto max-w-4xl p-6">
//       <div className="flex items-center justify-between">
//         <h1 className="text-2xl font-semibold">Dashboard</h1>
//         <div className="flex items-center gap-2">
//           <Link
//             href="/dashboard/settings/payments"
//             className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-100"
//           >
//             Payment settings
//           </Link>
//           <SignOutButton />
//         </div>
//       </div>
//       <p className="mt-1 text-sm text-gray-500">Signed in as {user.email}</p>

//       {formLink && (
//         <div className="mt-6 rounded-lg border p-4 text-sm">
//           <p className="font-medium">Your onboarding link</p>
//           <p className="mt-1 break-all text-gray-600">{formLink}</p>
//         </div>
//       )}

// <div className="mt-6 rounded-lg border p-4 text-sm">
//         <p className="font-medium">Automatic reminders</p>
//         <p className="mt-1 text-xs text-gray-500">
//           Sent to clients once a day around 9 am for unopened proposals, unpaid deposits and unpaid
//           invoices. Preview what is due before it goes out.
//         </p>
//         <RemindersPreview />
//       </div>

//       <h2 className="mt-10 text-lg font-semibold">Onboarding submissions</h2>
//       {submissions.length === 0 ? (
//         <p className="mt-2 text-sm text-gray-500">No submissions yet.</p>
//       ) : (
//         <ul className="mt-3 divide-y rounded-lg border">
//           {submissions.map((s) => (
//             <li key={s.id}>
//               <Link
//                 href={`/dashboard/submissions/${s.id}`}
//                 className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50"
//               >
//                 <div>
//                   <p className="font-medium">{s.name}</p>
//                   <p className="text-sm text-gray-500">
//                     {s.company ? `${s.company} · ` : ""}
//                     {s.currency} · {date(s.createdAt)}
//                   </p>
//                 </div>
//                 <span className="rounded-full border px-2 py-0.5 text-xs">
//                   {s.proposal ? "Proposal created" : s.status}
//                 </span>
//               </Link>
//             </li>
//           ))}
//         </ul>
//       )}

//       <h2 className="mt-10 text-lg font-semibold">Proposals</h2>
//       {proposals.length === 0 ? (
//         <p className="mt-2 text-sm text-gray-500">No proposals yet. Open a submission to create one.</p>
//       ) : (
//         <ul className="mt-3 divide-y rounded-lg border">
//           {proposals.map((p) => (
//             <li key={p.id}>
//               <Link
//                 href={`/dashboard/proposals/${p.id}`}
//                 className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50"
//               >
//                 <div>
//                   <p className="font-medium">{p.title}</p>
//                   <p className="text-sm text-gray-500">
//                     {p.client.name} ·{" "}
//                     {p.totalMinor > 0 ? formatMoney(p.totalMinor, p.currency) : "No fee set"}
//                   </p>
//                 </div>
//                 <span className="rounded-full border px-2 py-0.5 text-xs">{p.status}</span>
//               </Link>
//             </li>
//           ))}
//         </ul>
//       )}

//       <h2 className="mt-10 text-lg font-semibold">Invoices</h2>
//       {invoices.length === 0 ? (
//         <p className="mt-2 text-sm text-gray-500">
//           No invoices yet. Open a proposal whose deposit is paid to request the final payment.
//         </p>
//       ) : (
//         <ul className="mt-3 divide-y rounded-lg border">
//           {invoices.map((i) => (
//             <li key={i.id}>
//               <Link
//                 href={`/dashboard/proposals/${i.proposalId}`}
//                 className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50"
//               >
//                 <div>
//                   <p className="font-medium">
//                     {i.number} · {formatMoney(i.amountMinor, i.currency)}
//                   </p>
//                   <p className="text-sm text-gray-500">
//                     {i.client.name}
//                     {i.dueDate && i.status !== "PAID" ? ` · due ${date(i.dueDate)}` : ""}
//                   </p>
//                 </div>
//                 <span className="rounded-full border px-2 py-0.5 text-xs">
//                   {invoiceDisplayStatus(i.status, i.dueDate)}
//                 </span>
//               </Link>
//             </li>
//           ))}
//         </ul>
//       )}
//     </main>
//   );
// }



import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatMoney } from "@/lib/money";
import { invoiceDisplayStatus } from "@/lib/invoice";
import { ensureProfile } from "@/server/services/profile";
import { RemindersPreview } from "@/components/reminders-preview";

export const instant = false;

const date = (d: Date) =>
  d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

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

  const formLink = owner?.slug
    ? `${process.env.APP_URL ?? ""}/onboarding?u=${owner.slug}`
    : null;

  return (
    <main className="space-y-8">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your clients, proposals and invoices.
        </p>
      </div>

      {/* Onboarding link */}
      {formLink && (
        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold">Your onboarding link</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Share this link with prospective clients.
              </p>
            </div>
            <Link
              href={formLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Open onboarding form
            </Link>
          </div>
          <p className="mt-3 break-all rounded-lg bg-muted p-3 text-sm">
            {formLink}
          </p>
        </section>
      )}

      {/* Automatic reminders */}
      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="font-semibold">Automatic reminders</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sent to clients once a day around 9 am for unopened proposals,
          unpaid deposits and unpaid invoices. Preview what is due before it
          goes out.
        </p>
        <div className="mt-4">
          <RemindersPreview />
        </div>
      </section>

      {/* Onboarding submissions */}
      <section id="onboarding" className="scroll-mt-24 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Onboarding submissions</h2>
            <p className="text-sm text-muted-foreground">
              Recent enquiries from prospective clients.
            </p>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {submissions.length}
          </span>
        </div>

        {submissions.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">No submissions yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              New client enquiries will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {submissions.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/dashboard/submissions/${s.id}`}
                  className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {s.company ? `${s.company} · ` : ""}
                      {s.currency} · {date(s.createdAt)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border px-2.5 py-1 text-xs">
                    {s.proposal ? "Proposal created" : s.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Proposals */}
      <section id="proposals" className="scroll-mt-24 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Proposals</h2>
            <p className="text-sm text-muted-foreground">
              Proposals prepared for your clients.
            </p>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {proposals.length}
          </span>
        </div>

        {proposals.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">No proposals yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Open an onboarding submission to create your first proposal.
            </p>
          </div>
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {proposals.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/dashboard/proposals/${p.id}`}
                  className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {p.client.name} ·{" "}
                      {p.totalMinor > 0
                        ? formatMoney(p.totalMinor, p.currency)
                        : "No fee set"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border px-2.5 py-1 text-xs">
                    {p.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Invoices */}
      <section id="invoices" className="scroll-mt-24 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Invoices</h2>
            <p className="text-sm text-muted-foreground">
              Track client payments and outstanding balances.
            </p>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {invoices.length}
          </span>
        </div>

        {invoices.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">No invoices yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Invoices will appear here when they are created.
            </p>
          </div>
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {invoices.map((i) => (
              <li key={i.id}>
                <Link
                  href={`/dashboard/proposals/${i.proposalId}`}
                  className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {i.number} · {formatMoney(i.amountMinor, i.currency)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {i.client.name}
                      {i.dueDate && i.status !== "PAID"
                        ? ` · due ${date(i.dueDate)}`
                        : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border px-2.5 py-1 text-xs">
                    {invoiceDisplayStatus(i.status, i.dueDate)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
