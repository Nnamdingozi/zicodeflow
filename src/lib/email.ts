import "server-only";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Client emails need a verified domain; the resend.dev test sender can only email you. */
export function canEmailClients() {
  const from = process.env.EMAIL_FROM ?? "";
  return Boolean(resend) && Boolean(from) && !from.includes("resend.dev");
}

export function layout(title: string, bodyHtml: string) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 16px">${escapeHtml(title)}</h2>
  ${bodyHtml}
</div>`;
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}) {
  const from = process.env.EMAIL_FROM;
  if (!resend || !from) {
    console.warn("Email skipped: RESEND_API_KEY or EMAIL_FROM is not set");
    return { ok: false as const };
  }
  const { error } = await resend.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    replyTo: opts.replyTo,
  });
  if (error) {
    console.error("Email failed:", error);
    return { ok: false as const };
  }
  return { ok: true as const };
}