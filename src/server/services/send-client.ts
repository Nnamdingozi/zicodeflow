import "server-only";
import { db } from "@/lib/db";
import { canEmailClients, ctaButton, escapeHtml as h, layout, sendEmail } from "@/lib/email";
import { formatMoney, splitDeposit } from "@/lib/money";
import { contactEmails } from "@/lib/contact";

const DAY = 24 * 60 * 60 * 1000;

export type SendResult = { ok: true; to: string } | { ok: false; error: string };

const appUrl = () => (process.env.APP_URL ?? "").replace(/\/$/, "");

const dateLong = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const ownerSelect = {
  email: true,
  publicEmail: true,
  secondaryEmail: true,
  businessName: true,
  name: true,
} as const;

function sendProblem(): string | null {
  if (!canEmailClients()) {
    return "Email isn't configured: set RESEND_API_KEY and EMAIL_FROM (an address on your verified Resend domain).";
  }
  const base = appUrl();
  if (!base) return "APP_URL is not set, so the link in the email would be broken.";
  // Only block on the live site. Locally you can email yourself; the link then opens on your computer only.
  if (process.env.NODE_ENV === "production" && /localhost|127\.0\.0\.1/.test(base)) {
    return "APP_URL points to localhost, so your client could not open the link. Set it to your live address.";
  }
  return null;
}

async function logSend(a: {
  userId: string;
  proposalId?: string;
  invoiceId?: string;
  type: string;
  ok: boolean;
  error?: string;
}) {
  try {
    const now = new Date();
    await db.automationRun.create({
      data: {
        userId: a.userId,
        proposalId: a.proposalId ?? null,
        invoiceId: a.invoiceId ?? null,
        type: a.type,
        dedupeKey: `${a.type}:${a.proposalId ?? a.invoiceId}:${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
        status: a.ok ? "SENT" : "FAILED",
        scheduledAt: now,
        sentAt: a.ok ? now : null,
        error: a.error ? a.error.slice(0, 500) : null,
      },
    });
  } catch (e) {
    console.error("Could not log email", e);
  }
}

function summaryTable(rows: [string, string][]) {
  const body = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 16px 4px 0;color:#555">${h(k)}</td><td style="padding:4px 0"><strong>${h(v)}</strong></td></tr>`,
    )
    .join("");
  return `<table style="border-collapse:collapse;font-size:14px;margin:16px 0">${body}</table>`;
}

export async function sendProposalEmail(userId: string, proposalId: string): Promise<SendResult> {
  const p = await db.proposal.findFirst({
    where: { id: proposalId, userId },
    include: { client: true, user: { select: ownerSelect } },
  });
  if (!p) return { ok: false, error: "Proposal not found." };
  if (p.status !== "DRAFT" && p.status !== "SENT" && p.status !== "VIEWED") {
    return { ok: false, error: "This proposal has already been answered." };
  }
  if (p.totalMinor <= 0) return { ok: false, error: "Save a fee first." };

  const problem = sendProblem();
  if (problem) return { ok: false, error: problem };

  // Publish if it is still a draft, and renew the validity date if it was missing or has lapsed.
  const now = new Date();
  const needsDate = p.validUntil === null || p.validUntil < now;
  const validUntil = needsDate ? new Date(now.getTime() + 14 * DAY) : (p.validUntil as Date);
  if (p.status === "DRAFT" || needsDate) {
    await db.proposal.update({
      where: { id: p.id },
      data: {
        ...(p.status === "DRAFT" ? { status: "SENT" as const, sentAt: now } : {}),
        validUntil,
      },
    });
  }

  const business = p.user.businessName || p.user.name;
  const first = p.client.name.split(" ")[0] || p.client.name;
  const { deposit } = splitDeposit(p.totalMinor, p.depositPercent);
  const url = `${appUrl()}/p/${p.token}`;

  const body = `<p style="font-size:14px;line-height:1.6">Hi ${h(first)},</p>
    <p style="font-size:14px;line-height:1.6">Thank you for sharing the details of your project. Your proposal is ready to review.</p>
    ${summaryTable([
      ["Proposal", p.title],
      ["Total", formatMoney(p.totalMinor, p.currency)],
      [`Deposit on acceptance (${p.depositPercent}%)`, formatMoney(deposit, p.currency)],
      ["Valid until", dateLong(validUntil)],
    ])}
    ${ctaButton(url, "View proposal")}
    <p style="font-size:13px;color:#555;line-height:1.6">You can accept or decline from that page. If you have any questions, simply reply to this email.</p>
    <p style="font-size:12px;color:#777;line-height:1.6">If the button does not work, copy this link into your browser:<br>${h(url)}</p>`;

  const res = await sendEmail({
    to: p.client.email,
    subject: `Your proposal from ${business}`,
    html: layout(`Your proposal from ${business}`, body),
    replyTo: contactEmails(p.user)[0],
    fromName: business,
  });

  await logSend({
    userId,
    proposalId: p.id,
    type: "proposal_email",
    ok: res.ok,
    error: res.ok ? undefined : res.error,
  });

  if (!res.ok) {
    const note = p.status === "DRAFT" ? " The proposal is now published, so Copy link still works." : "";
    return { ok: false, error: `The email could not be sent.${note} ${res.error ?? ""}`.trim() };
  }
  return { ok: true, to: p.client.email };
}

export async function sendInvoiceEmail(userId: string, invoiceId: string): Promise<SendResult> {
  const inv = await db.invoice.findFirst({
    where: { id: invoiceId, userId },
    include: { client: true, proposal: true, user: { select: ownerSelect } },
  });
  if (!inv) return { ok: false, error: "Invoice not found." };
  if (inv.status === "PAID") return { ok: false, error: "This invoice is already paid." };
  if (inv.status !== "SENT" && inv.status !== "OVERDUE") {
    return { ok: false, error: "This invoice can't be emailed." };
  }

  const problem = sendProblem();
  if (problem) return { ok: false, error: problem };

  const business = inv.user.businessName || inv.user.name;
  const first = inv.client.name.split(" ")[0] || inv.client.name;
  const url = `${appUrl()}/i/${inv.token}`;

  const body = `<p style="font-size:14px;line-height:1.6">Hi ${h(first)},</p>
    <p style="font-size:14px;line-height:1.6">Here is your invoice for the final payment on <em>${h(inv.proposal.title)}</em>.</p>
    ${summaryTable([
      ["Invoice", inv.number],
      ["Amount due", formatMoney(inv.amountMinor, inv.currency)],
      ["Due", inv.dueDate ? dateLong(inv.dueDate) : "On receipt"],
    ])}
    ${ctaButton(url, "View and pay invoice")}
    <p style="font-size:13px;color:#555;line-height:1.6">If you have any questions, simply reply to this email.</p>
    <p style="font-size:12px;color:#777;line-height:1.6">If the button does not work, copy this link into your browser:<br>${h(url)}</p>`;

  const res = await sendEmail({
    to: inv.client.email,
    subject: `Invoice ${inv.number} from ${business}`,
    html: layout(`Invoice ${inv.number}`, body),
    replyTo: contactEmails(inv.user)[0],
    fromName: business,
  });

  await logSend({
    userId,
    invoiceId: inv.id,
    type: "invoice_email",
    ok: res.ok,
    error: res.ok ? undefined : res.error,
  });

  if (!res.ok) return { ok: false, error: `The email could not be sent. ${res.error ?? ""}`.trim() };
  return { ok: true, to: inv.client.email };
}