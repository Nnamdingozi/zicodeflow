import "server-only";
import { db } from "@/lib/db";
import { canEmailClients, ctaButton, escapeHtml as h, layout, sendEmail } from "@/lib/email";
import { contactEmails } from "@/lib/contact";
import { ensureProfile } from "@/server/services/profile";

const appUrl = () => (process.env.APP_URL ?? "").replace(/\/$/, "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PER_HOUR = 20;

export type InviteResult = { ok: true; to: string } | { ok: false; error: string };

export async function sendOnboardingInvite(
  userId: string,
  rawName: string,
  rawEmail: string,
): Promise<InviteResult> {
  const email = rawEmail.trim().toLowerCase();
  const name = rawName.trim().slice(0, 100);
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return { ok: false, error: "Enter a valid email address." };
  }

  if (!canEmailClients()) {
    return {
      ok: false,
      error: "Email isn't configured: set RESEND_API_KEY and EMAIL_FROM (an address on your verified Resend domain).",
    };
  }
  const base = appUrl();
  if (!base) return { ok: false, error: "APP_URL is not set, so the link in the email would be broken." };
  if (process.env.NODE_ENV === "production" && /localhost|127\.0\.0\.1/.test(base)) {
    return { ok: false, error: "APP_URL points to localhost, so your client could not open the link." };
  }

  // Simple safeguard against misuse: a limited number of invites per hour.
  const recent = await db.automationRun.count({
    where: {
      userId,
      type: "onboarding_invite",
      createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (recent >= MAX_PER_HOUR) {
    return { ok: false, error: "Too many invites in the last hour. Please try again later." };
  }

  const profile = await ensureProfile(userId);
  const owner = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, publicEmail: true, secondaryEmail: true, businessName: true, name: true },
  });
  if (!profile || !owner) return { ok: false, error: "Account not found." };

  const business = owner.businessName || owner.name;
  const first = name.split(" ")[0];
  const link = `${base}/onboarding?u=${encodeURIComponent(profile.slug)}`;

  const body = `<p style="font-size:14px;line-height:1.6">Hi${first ? ` ${h(first)}` : ""},</p>
    <p style="font-size:14px;line-height:1.6">Thank you for your interest in working with ${h(business)}. To put together the right proposal, I would like to learn about your project.</p>
    <p style="font-size:14px;line-height:1.6">Please fill in this short form. It takes about five minutes, and I will send you a proposal after reviewing your answers.</p>
    ${ctaButton(link, "Tell us about your project")}
    <p style="font-size:13px;color:#555;line-height:1.6">If you have any questions, simply reply to this email.</p>
    <p style="font-size:12px;color:#777;line-height:1.6">If the button does not work, copy this link into your browser:<br>${h(link)}</p>`;

  const res = await sendEmail({
    to: email,
    subject: `${business}: tell us about your project`,
    html: layout(`Let's plan your website`, body),
    replyTo: contactEmails(owner)[0],
    fromName: business,
  });

  try {
    const now = new Date();
    await db.automationRun.create({
      data: {
        userId,
        type: "onboarding_invite",
        dedupeKey: `onboarding_invite:${userId}:${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
        status: res.ok ? "SENT" : "FAILED",
        scheduledAt: now,
        sentAt: res.ok ? now : null,
        error: res.ok ? null : (res.error ?? "").slice(0, 500),
      },
    });
  } catch (e) {
    console.error("Could not log invite", e);
  }

  if (!res.ok) return { ok: false, error: `The email could not be sent. ${res.error ?? ""}`.trim() };
  return { ok: true, to: email };
}