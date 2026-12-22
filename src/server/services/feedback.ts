import "server-only";
import { db } from "@/lib/db";
import { canEmailClients, ctaButton, escapeHtml as h, layout, sendEmail } from "@/lib/email";
import { contactEmails } from "@/lib/contact";
import { feedbackCopy } from "@/lib/feedback-copy";
import { newToken } from "@/lib/tokens";
import type { SendResult } from "@/server/services/send-client";

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

/** Sends (or resends) the feedback request right away, from the proposal page. */
export async function sendFeedbackRequestNow(userId: string, proposalId: string): Promise<SendResult> {
  const base = (process.env.APP_URL ?? "").replace(/\/$/, "");
  if (!canEmailClients()) {
    return { ok: false, error: "Email isn't configured (RESEND_API_KEY and EMAIL_FROM on your verified domain)." };
  }
  if (!base) return { ok: false, error: "APP_URL is not set." };
  if (process.env.NODE_ENV === "production" && /localhost|127\.0\.0\.1/.test(base)) {
    return { ok: false, error: "APP_URL points to localhost, so your client could not open the link." };
  }

  const p = await db.proposal.findFirst({
    where: { id: proposalId, userId },
    include: {
      client: true,
      user: {
        select: { email: true, publicEmail: true, secondaryEmail: true, businessName: true, name: true },
      },
      feedback: true,
      invoices: { where: { kind: "BALANCE", status: "PAID" }, select: { id: true }, take: 1 },
    },
  });
  if (!p) return { ok: false, error: "Proposal not found." };
  if (p.invoices.length === 0) {
    return { ok: false, error: "You can request feedback once the final invoice is paid." };
  }
  if (p.feedback?.submittedAt) return { ok: false, error: "This client has already sent feedback." };

  let token = p.feedback?.token;
  if (!token) {
    token = newToken();
    try {
      await db.feedback.create({ data: { userId, proposalId: p.id, token } });
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      const existing = await db.feedback.findUnique({ where: { proposalId: p.id } });
      if (existing) token = existing.token;
    }
  }

  // The first send takes the automatic request's slot, so the daily job will not send it again.
  const now = new Date();
  let key = `feedback_request:${p.id}`;
  let type = "feedback_request";
  try {
    await db.automationRun.create({
      data: { userId, proposalId: p.id, type, dedupeKey: key, status: "SCHEDULED", scheduledAt: now },
    });
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    type = "feedback_resend";
    key = `feedback_resend:${p.id}:${now.getTime()}`;
    await db.automationRun.create({
      data: { userId, proposalId: p.id, type, dedupeKey: key, status: "SCHEDULED", scheduledAt: now },
    });
  }

  const first = p.client.name.split(" ")[0] || p.client.name;
  const business = p.user.businessName || p.user.name;
  const copy = feedbackCopy("request", { title: p.title, first });
  const url = `${base}/feedback/${token}`;
  const paras = copy.paragraphs
    .map((t) => `<p style="font-size:14px;line-height:1.6">${h(t)}</p>`)
    .join("");
  const body = `<p style="font-size:14px;line-height:1.6">Hi ${h(first)},</p>
    ${paras}
    ${ctaButton(url, copy.cta)}
    <p style="font-size:13px;color:#555;line-height:1.6">If you have any questions, simply reply to this email.</p>
    <p style="font-size:12px;color:#777;line-height:1.6">If the button does not work, copy this link into your browser:<br>${h(url)}</p>`;

  const res = await sendEmail({
    to: p.client.email,
    subject: copy.subject,
    html: layout(copy.subject, body),
    replyTo: contactEmails(p.user)[0],
    fromName: business,
  });

  await db.automationRun.updateMany({
    where: { dedupeKey: key },
    data: {
      status: res.ok ? "SENT" : "FAILED",
      sentAt: res.ok ? new Date() : null,
      error: res.ok ? null : (res.error ?? "").slice(0, 500),
    },
  });

  if (!res.ok) return { ok: false, error: `The email could not be sent. ${res.error ?? ""}`.trim() };
  return { ok: true, to: p.client.email };
}