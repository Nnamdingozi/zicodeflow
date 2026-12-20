// import "server-only";
// import { Resend } from "resend";

// const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// export function escapeHtml(s: string) {
//   return s
//     .replace(/&/g, "&amp;")
//     .replace(/</g, "&lt;")
//     .replace(/>/g, "&gt;")
//     .replace(/"/g, "&quot;")
//     .replace(/'/g, "&#39;");
// }

// /** Client emails need a verified domain; the resend.dev test sender can only email you. */
// export function canEmailClients() {
//   const from = process.env.EMAIL_FROM ?? "";
//   return Boolean(resend) && Boolean(from) && !from.includes("resend.dev");
// }

// export function layout(title: string, bodyHtml: string) {
//   return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111">
//   <h2 style="margin:0 0 16px">${escapeHtml(title)}</h2>
//   ${bodyHtml}
// </div>`;
// }

// export async function sendEmail(opts: {
//   to: string;
//   subject: string;
//   html: string;
//   replyTo?: string;
// }) {
//   const from = process.env.EMAIL_FROM;
//   if (!resend || !from) {
//     console.warn("Email skipped: RESEND_API_KEY or EMAIL_FROM is not set");
//     return { ok: false as const };
//   }
//   const { error } = await resend.emails.send({
//     from,
//     to: opts.to,
//     subject: opts.subject,
//     html: opts.html,
//     replyTo: opts.replyTo,
//   });
//   if (error) {
//     console.error("Email failed:", error);
//     return { ok: false as const };
//   }
//   return { ok: true as const };
// }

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

/** The bare address inside EMAIL_FROM, for example hello@yourdomain.com. */
function fromAddress() {
  const raw = process.env.EMAIL_FROM ?? "";
  const m = raw.match(/<([^>]+)>/);
  return (m ? m[1] : raw).trim();
}

/** Resend and a sending address on your verified domain are configured. */
export function canEmailClients() {
  return Boolean(resend) && fromAddress().includes("@");
}

export function layout(title: string, bodyHtml: string) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 16px">${escapeHtml(title)}</h2>
  ${bodyHtml}
</div>`;
}

export function ctaButton(url: string, label: string) {
  return `<p style="margin:24px 0"><a href="${escapeHtml(url)}" style="background:#111;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;display:inline-block">${escapeHtml(label)}</a></p>`;
}

export type EmailResult = { ok: true } | { ok: false; error?: string };

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  fromName?: string;
}): Promise<EmailResult> {
  const addr = fromAddress();
  if (!resend || !addr) {
    console.warn("Email skipped: RESEND_API_KEY or EMAIL_FROM is not set");
    return { ok: false, error: "Email is not configured" };
  }

  // A display name such as the user's business name, on top of the verified address.
  const name = opts.fromName?.replace(/[<>"\r\n]/g, "").trim();
  const from = name ? `${name} <${addr}>` : (process.env.EMAIL_FROM as string);

  const { error } = await resend.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    replyTo: opts.replyTo,
  });
  if (error) {
    console.error("Email failed:", error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}