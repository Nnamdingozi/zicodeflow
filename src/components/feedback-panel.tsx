import { db } from "@/lib/db";
import { emailFeedbackRequest } from "@/server/actions/feedback";
import { SendEmailButton } from "@/components/send-email-button";
import { CopyLinkButton } from "@/components/copy-link-button";

const dateLong = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export async function FeedbackPanel({ proposalId, userId }: { proposalId: string; userId: string }) {
  const p = await db.proposal.findFirst({
    where: { id: proposalId, userId },
    select: {
      feedback: true,
      invoices: { where: { kind: "BALANCE", status: "PAID" }, select: { id: true }, take: 1 },
    },
  });
  if (!p || p.invoices.length === 0) return null;

  const fb = p.feedback;
  const baseUrl = (process.env.APP_URL ?? "").replace(/\/$/, "");

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4">
      <div className="rounded-md border bg-white p-3 text-sm">
        <p className="font-medium">Client feedback</p>

        {fb?.submittedAt ? (
          <div className="mt-2 flex flex-col gap-1">
            <p>
              Rating: <strong>{fb.rating}/5</strong>
              <span className="ml-2 text-xs text-gray-500">received {dateLong(fb.submittedAt)}</span>
            </p>
            {fb.comment && <p className="whitespace-pre-line text-gray-700">{fb.comment}</p>}
            <p className="text-xs text-gray-500">
              Permission to quote as a testimonial: {fb.canPublish ? "yes" : "no"}
            </p>
          </div>
        ) : (
          <div className="mt-2 flex flex-col gap-2">
            <p className="text-xs text-gray-500">
              {fb
                ? `Requested ${dateLong(fb.requestedAt)}. No answer yet.`
                : "The thank-you email sent at payment includes the feedback link. You can also send a request now."}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <SendEmailButton
                action={emailFeedbackRequest}
                idName="proposalId"
                idValue={proposalId}
                label={fb ? "Resend feedback request" : "Send feedback request now"}
              />
              {fb && <CopyLinkButton token={fb.token} base="feedback" baseUrl={baseUrl} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}