import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatMoney, fromMinor, splitDeposit } from "@/lib/money";
import { invoiceDisplayStatus } from "@/lib/invoice";
import { markProposalSent } from "@/server/actions/proposals";
import { createBalanceInvoice, voidInvoice } from "@/server/actions/invoices";
import { emailInvoice, emailProposal } from "@/server/actions/send-client";
import { ProposalView } from "@/components/proposal/proposal-view";
import { FeeEditor } from "@/components/proposal/fee-editor";
import { CopyLinkButton } from "@/components/copy-link-button";
import { SendEmailButton } from "@/components/send-email-button";
import { FeedbackPanel } from "@/components/feedback-panel";
import { ManualPaymentPanel } from "@/components/manual-payment-panel";
import type { ProposalContent } from "@/lib/proposal/content";

export const instant = false;

const dateLong = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft (not live)",
  SENT: "Published",
  VIEWED: "Viewed by client",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

const noteOf = (raw: unknown) => ((raw as { note?: string } | null)?.note ?? null) || null;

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

  const baseUrl = (process.env.APP_URL ?? "").replace(/\/$/, "");
  const mainFee = p.items[0] ? fromMinor(p.items[0].unitMinor, p.currency) : 0;
  const isDraft = p.status === "DRAFT";
  const depositPaid = p.payments.find((x) => x.kind === "DEPOSIT" && x.status === "SUCCESS");
  const depositPending = p.payments.find((x) => x.kind === "DEPOSIT" && x.status === "PENDING");
  const { deposit, balance } = splitDeposit(p.totalMinor, p.depositPercent);
  const activeInvoice = p.invoices.find((i) => i.kind === "BALANCE" && i.status !== "VOID");

  // Payments the client says they made by bank transfer or stablecoin, waiting for you to confirm.
  const reportedDeposit = p.payments.find(
    (x) => x.provider === "manual" && x.status === "PENDING" && x.kind === "DEPOSIT",
  );
  const reportedInvoice = activeInvoice
    ? p.payments.find(
        (x) => x.provider === "manual" && x.status === "PENDING" && x.invoiceId === activeInvoice.id,
      )
    : undefined;

  const [proposalEmail, invoiceEmail] = await Promise.all([
    db.automationRun.findFirst({
      where: { proposalId: p.id, type: "proposal_email", status: "SENT" },
      orderBy: { sentAt: "desc" },
      select: { sentAt: true },
    }),
    activeInvoice
      ? db.automationRun.findFirst({
          where: { invoiceId: activeInvoice.id, type: "invoice_email", status: "SENT" },
          orderBy: { sentAt: "desc" },
          select: { sentAt: true },
        })
      : Promise.resolve(null),
  ]);

  return (
    <div>
      <div className="border-b bg-gray-50">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <Link href="/dashboard" className="text-sm text-gray-500 hover:underline">
              Back to dashboard
            </Link>
            <div className="flex items-center gap-2">
              <span className="rounded-full border px-2 py-0.5 text-xs">
                {STATUS_LABEL[p.status] ?? p.status}
              </span>
              {!isDraft && <CopyLinkButton token={p.token} baseUrl={baseUrl} />}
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
              <form
                action={markProposalSent}
                className="flex flex-col gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm"
              >
                <input type="hidden" name="proposalId" value={p.id} />
                <p className="font-medium">
                  This proposal is a draft. Your client can&apos;t open it yet.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    disabled={p.totalMinor === 0}
                    className="rounded-md border border-black px-4 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Publish without emailing
                  </button>
                  <span className="text-xs text-gray-600">
                    {p.totalMinor === 0
                      ? "Save a fee first."
                      : "Makes the link live so you can send it yourself with Copy link."}
                  </span>
                </div>
              </form>
            </>
          ) : (
            <p className="text-xs text-gray-500">Published. Use Copy link, or email it below.</p>
          )}

          {(isDraft || p.status === "SENT" || p.status === "VIEWED") && p.totalMinor > 0 && (
            <div className="rounded-md border bg-white p-3 text-sm">
              <p className="font-medium">Email to {p.client.name}</p>
              <p className="mt-1 text-xs text-gray-500">
                Goes to {p.client.email}.{" "}
                {proposalEmail?.sentAt
                  ? `Last emailed ${dateLong(proposalEmail.sentAt)}.`
                  : "Not emailed yet."}
              </p>
              <div className="mt-2">
                <SendEmailButton
                  action={emailProposal}
                  idName="proposalId"
                  idValue={p.id}
                  label={isDraft ? "Publish and email proposal" : "Resend email"}
                  hint={isDraft ? "Publishes the link and emails it from your verified address." : undefined}
                />
              </div>
            </div>
          )}

          {p.status === "ACCEPTED" && (
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              <p className="font-medium">
                Accepted{p.acceptedAt ? ` on ${dateLong(p.acceptedAt)}` : ""}
              </p>
              {depositPaid ? (
                <p className="mt-1">
                  Deposit paid: {formatMoney(depositPaid.amountMinor, depositPaid.currency)}
                  {depositPaid.chargeCurrency === "NGN" &&
                    depositPaid.currency !== "NGN" &&
                    ` (charged ${formatMoney(depositPaid.ngnAmountMinor, "NGN")} at ${Number(depositPaid.fxRate).toFixed(2)} NGN per ${depositPaid.currency})`}
                  {depositPaid.channel ? ` via ${depositPaid.channel}` : ""}
                  {` · ${depositPaid.provider === "flutterwave" ? "Flutterwave" : depositPaid.provider === "manual" ? "marked received manually" : "Paystack"}`}.
                </p>
              ) : depositPending ? (
                <p className="mt-1">
                  {reportedDeposit
                    ? "The client reported a deposit payment. Confirm it below once it arrives."
                    : "Deposit payment started but not completed yet."}
                </p>
              ) : (
                <p className="mt-1">Waiting for the client to pay the deposit.</p>
              )}
            </div>
          )}

          {p.status === "ACCEPTED" && depositPaid && (
            <div className="rounded-md border bg-white p-3 text-sm">
              <p className="font-medium">Final payment ({100 - p.depositPercent}%)</p>
              {activeInvoice ? (
                <div className="mt-2 flex flex-col gap-3">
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
                    <CopyLinkButton token={activeInvoice.token} base="i" baseUrl={baseUrl} />
                    {activeInvoice.status !== "PAID" && (
                      <form action={voidInvoice}>
                        <input type="hidden" name="invoiceId" value={activeInvoice.id} />
                        <button className="rounded-md border px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
                          Void invoice
                        </button>
                      </form>
                    )}
                  </div>
                  {activeInvoice.status !== "PAID" && (
                    <div className="flex flex-col gap-1">
                      <p className="text-xs text-gray-500">
                        Goes to {p.client.email}.{" "}
                        {invoiceEmail?.sentAt
                          ? `Last emailed ${dateLong(invoiceEmail.sentAt)}.`
                          : "Not emailed yet."}
                      </p>
                      <SendEmailButton
                        action={emailInvoice}
                        idName="invoiceId"
                        idValue={activeInvoice.id}
                        label={invoiceEmail?.sentAt ? "Resend invoice email" : "Email invoice"}
                      />
                    </div>
                  )}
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

          {p.status === "ACCEPTED" && !depositPaid && (
            <ManualPaymentPanel
              proposalId={p.id}
              invoiceId={null}
              label={`Received the deposit (${formatMoney(deposit, p.currency)}) by bank transfer or stablecoin?`}
              reportedMethod={reportedDeposit?.channel ?? null}
              reportedNote={noteOf(reportedDeposit?.rawEvent)}
            />
          )}
          {p.status === "ACCEPTED" && depositPaid && activeInvoice && activeInvoice.status !== "PAID" && (
            <ManualPaymentPanel
              proposalId={p.id}
              invoiceId={activeInvoice.id}
              label={`Received the final payment (${formatMoney(activeInvoice.amountMinor, activeInvoice.currency)}) another way?`}
              reportedMethod={reportedInvoice?.channel ?? null}
              reportedNote={noteOf(reportedInvoice?.rawEvent)}
            />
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

      <FeedbackPanel proposalId={p.id} userId={user.id} />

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