import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatMoney, fromMinor, splitDeposit } from "@/lib/money";
import { invoiceDisplayStatus } from "@/lib/invoice";
import { markProposalSent } from "@/server/actions/proposals";
import { createBalanceInvoice, voidInvoice } from "@/server/actions/invoices";
import { ProposalView } from "@/components/proposal/proposal-view";
import { FeeEditor } from "@/components/proposal/fee-editor";
import { CopyLinkButton } from "@/components/copy-link-button";
import type { ProposalContent } from "@/lib/proposal/content";

export const instant = false;

const dateLong = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function ProposalPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const p = await db.proposal.findFirst({
    where: { id, userId: user.id },
    include: {
      items: { orderBy: { position: "asc" } },
      client: true,
      declineReason: true,
      payments: { orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!p) notFound();

  const mainFee = p.items[0] ? fromMinor(p.items[0].unitMinor, p.currency) : 0;
  const isDraft = p.status === "DRAFT";
  const depositPaid = p.payments.find((x) => x.kind === "DEPOSIT" && x.status === "SUCCESS");
  const depositPending = p.payments.find((x) => x.kind === "DEPOSIT" && x.status === "PENDING");
  const { balance } = splitDeposit(p.totalMinor, p.depositPercent);
  const activeInvoice = p.invoices.find((i) => i.kind === "BALANCE" && i.status !== "VOID");

  return (
    <div>
      <div className="border-b bg-gray-50">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <Link href="/dashboard" className="text-sm text-gray-500 hover:underline">
              Back to dashboard
            </Link>
            <div className="flex items-center gap-2">
              <span className="rounded-full border px-2 py-0.5 text-xs">{p.status}</span>
              <CopyLinkButton token={p.token} />
            </div>
          </div>

          {isDraft ? (
            <>
              <FeeEditor
                proposalId={p.id}
                currency={p.currency}
                depositPercent={p.depositPercent}
                initialAmount={mainFee}
              />
              <form action={markProposalSent} className="flex flex-wrap items-center gap-3 text-sm">
                <input type="hidden" name="proposalId" value={p.id} />
                <button
                  disabled={p.totalMinor === 0}
                  className="rounded-md border border-black px-4 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Mark as sent
                </button>
                <span className="text-xs text-gray-500">
                  {p.totalMinor === 0
                    ? "Save a fee first. The link goes live when you mark the proposal as sent."
                    : "The link goes live when you mark the proposal as sent."}
                </span>
              </form>
            </>
          ) : (
            <p className="text-xs text-gray-500">
              The link is live. Send it to {p.client.name} using Copy link.
            </p>
          )}

          {p.status === "ACCEPTED" && (
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              <p className="font-medium">
                Accepted{p.acceptedAt ? ` on ${dateLong(p.acceptedAt)}` : ""}
              </p>
              {depositPaid ? (
                <p className="mt-1">
                  Deposit paid: {formatMoney(depositPaid.amountMinor, depositPaid.currency)}
                  {depositPaid.currency !== "NGN" &&
                    ` (charged ${formatMoney(depositPaid.ngnAmountMinor, "NGN")} at ${Number(depositPaid.fxRate).toFixed(2)} NGN per ${depositPaid.currency})`}
                  {depositPaid.channel ? ` via ${depositPaid.channel}` : ""}.
                </p>
              ) : depositPending ? (
                <p className="mt-1">Deposit payment started but not completed yet.</p>
              ) : (
                <p className="mt-1">Waiting for the client to pay the deposit.</p>
              )}
            </div>
          )}

          {p.status === "ACCEPTED" && depositPaid && (
            <div className="rounded-md border bg-white p-3 text-sm">
              <p className="font-medium">Final payment ({100 - p.depositPercent}%)</p>
              {activeInvoice ? (
                <div className="mt-2 flex flex-col gap-2">
                  <p>
                    Invoice {activeInvoice.number}:{" "}
                    {formatMoney(activeInvoice.amountMinor, activeInvoice.currency)}
                    <span className="ml-2 rounded-full border px-2 py-0.5 text-xs">
                      {invoiceDisplayStatus(activeInvoice.status, activeInvoice.dueDate)}
                    </span>
                    {activeInvoice.status !== "PAID" && activeInvoice.dueDate
                      ? ` · due ${dateLong(activeInvoice.dueDate)}`
                      : ""}
                    {activeInvoice.paidAt ? ` · paid ${dateLong(activeInvoice.paidAt)}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyLinkButton token={activeInvoice.token} base="i" />
                    {activeInvoice.status !== "PAID" && (
                      <form action={voidInvoice}>
                        <input type="hidden" name="invoiceId" value={activeInvoice.id} />
                        <button className="rounded-md border px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
                          Void invoice
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              ) : (
                <form action={createBalanceInvoice} className="mt-2 flex flex-wrap items-center gap-3">
                  <input type="hidden" name="proposalId" value={p.id} />
                  <button className="rounded-md bg-black px-4 py-2 text-white">
                    Request final payment ({formatMoney(balance, p.currency)})
                  </button>
                  <span className="text-xs text-gray-500">
                    Creates an invoice and a payment link for the balance. Send it when the website
                    is ready.
                  </span>
                </form>
              )}
            </div>
          )}

          {p.status === "DECLINED" && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <p className="font-medium">
                Declined{p.declinedAt ? ` on ${dateLong(p.declinedAt)}` : ""}
              </p>
              <p className="mt-1">Reason: {p.declineReason?.category ?? "Not given"}</p>
              {p.declineReason?.reason && (
                <p className="mt-1 whitespace-pre-line">{p.declineReason.reason}</p>
              )}
            </div>
          )}
        </div>
      </div>

      <ProposalView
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
        }}
      />
    </div>
  );
}