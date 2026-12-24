
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatMoney } from "@/lib/money";
import { invoiceDisplayStatus } from "@/lib/invoice";

export const instant = false;

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default async function InvoicesPage() {
  const user = await requireUser();

  const invoices = await db.invoice.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      number: true,
      status: true,
      currency: true,
      amountMinor: true,
      dueDate: true,
      proposalId: true,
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
          Invoices
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Track client invoices, payment amounts and outstanding balances.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="font-semibold">All invoices</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your recently generated invoices.
            </p>
          </div>

          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {invoices.length}{" "}
            {invoices.length === 1 ? "invoice" : "invoices"}
          </span>
        </div>

        {invoices.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <h3 className="font-medium">No invoices yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Invoices generated from your proposals will appear here.
            </p>
            <Link
              href="/dashboard/proposals"
              className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              View proposals
            </Link>
          </div>
        ) : (
          <div className="divide-y">
            {invoices.map((invoice) => (
              <Link
                key={invoice.id}
                href={`/dashboard/proposals/${invoice.proposalId}`}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium">{invoice.number}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {invoice.client.name} ·{" "}
                    {formatMoney(invoice.amountMinor, invoice.currency)}
                    {" · "}
                    {formatDate(invoice.createdAt)}
                  </p>
                  {invoice.dueDate && invoice.status !== "PAID" && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Due {formatDate(invoice.dueDate)}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium">
                    {invoiceDisplayStatus(invoice.status, invoice.dueDate)}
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
