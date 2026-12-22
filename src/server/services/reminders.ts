import "server-only";
import { db } from "@/lib/db";
import { canEmailClients, ctaButton, escapeHtml as h, layout, sendEmail } from "@/lib/email";
import { formatMoney, splitDeposit } from "@/lib/money";
import { contactEmails } from "@/lib/contact";
import { feedbackCopy } from "@/lib/feedback-copy";
import { newToken } from "@/lib/tokens";

const DAY = 24 * 60 * 60 * 1000;
const MAX_PER_RUN = 25;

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

type Owner = {
  email: string;
  publicEmail: string | null;
  secondaryEmail: string | null;
  businessName: string | null;
  name: string;
};

type Candidate = {
  key: string;
  type: string;
  label: string;
  userId: string;
  proposalId?: string;
  invoiceId?: string;
  to: string;
  subject: string;
  html: string;
  fromName: string;
  replyTo: string;
  /** Runs after the reminder is claimed and before it is sent. */
  prepare?: () => Promise<void>;
};

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

function candidate(a: {
  key: string;
  type: string;
  label: string;
  userId: string;
  proposalId?: string;
  invoiceId?: string;
  owner: Owner;
  client: { name: string; email: string };
  subject: string;
  paragraphs: string[];
  details?: [string, string][];
  url: string;
  cta: string;
  prepare?: () => Promise<void>;
}): Candidate {
  const first = a.client.name.split(" ")[0] || a.client.name;
  const paras = a.paragraphs
    .map((p) => `<p style="font-size:14px;line-height:1.6">${h(p)}</p>`)
    .join("");
  const table = a.details
    ? `<table style="border-collapse:collapse;font-size:14px;margin:16px 0">${a.details
        .map(
          ([k, v]) =>
            `<tr><td style="padding:4px 16px 4px 0;color:#555">${h(k)}</td><td style="padding:4px 0"><strong>${h(v)}</strong></td></tr>`,
        )
        .join("")}</table>`
    : "";
  const body = `<p style="font-size:14px;line-height:1.6">Hi ${h(first)},</p>
    ${paras}${table}
    ${ctaButton(a.url, a.cta)}
    <p style="font-size:13px;color:#555;line-height:1.6">If you have any questions, simply reply to this email.</p>
    <p style="font-size:12px;color:#777;line-height:1.6">If the button does not work, copy this link into your browser:<br>${h(a.url)}</p>`;

  return {
    key: a.key,
    type: a.type,
    label: a.label,
    userId: a.userId,
    proposalId: a.proposalId,
    invoiceId: a.invoiceId,
    to: a.client.email,
    subject: a.subject,
    html: layout(a.subject, body),
    fromName: a.owner.businessName || a.owner.name,
    replyTo: contactEmails(a.owner)[0],
    prepare: a.prepare,
  };
}

async function collect(userId?: string): Promise<Candidate[]> {
  const now = new Date();
  const ago = (d: number) => new Date(now.getTime() - d * DAY);
  const base = appUrl();
  const scope = userId ? { userId } : {};
  const out: Candidate[] = [];

  // ── Proposals ──
  const proposals = await db.proposal.findMany({
    where: {
      ...scope,
      createdAt: { gt: ago(60) },
      status: { in: ["SENT", "VIEWED", "ACCEPTED"] },
    },
    include: {
      client: true,
      user: { select: ownerSelect },
      payments: { where: { kind: "DEPOSIT", status: "SUCCESS" }, select: { id: true }, take: 1 },
    },
  });

  for (const p of proposals) {
    const common = { userId: p.userId, proposalId: p.id, owner: p.user, client: p.client };
    const { deposit } = splitDeposit(p.totalMinor, p.depositPercent);
    const link = `${base}/p/${p.token}`;

    if (p.status === "SENT" || p.status === "VIEWED") {
      if (!p.validUntil || p.validUntil <= now) continue;
      const details: [string, string][] = [
        ["Total", formatMoney(p.totalMinor, p.currency)],
        [`Deposit on acceptance (${p.depositPercent}%)`, formatMoney(deposit, p.currency)],
        ["Valid until", dateLong(p.validUntil)],
      ];

      if (p.validUntil.getTime() - now.getTime() <= 2 * DAY) {
        out.push(
          candidate({
            ...common,
            key: `proposal_expiring:${p.id}`,
            type: "proposal_expiring",
            label: `Proposal expiring: ${p.client.name}`,
            subject: `Your proposal expires on ${dateLong(p.validUntil)}`,
            paragraphs: [
              `A quick reminder that the proposal for ${p.title} is valid until ${dateLong(p.validUntil)}. After that date the quote will need to be refreshed.`,
            ],
            details,
            url: link,
            cta: "View proposal",
          }),
        );
      } else if (p.status === "SENT" && p.sentAt && p.sentAt <= ago(2) && p.sentAt > ago(6)) {
        out.push(
          candidate({
            ...common,
            key: `proposal_nudge:${p.id}`,
            type: "proposal_nudge",
            label: `Proposal not opened: ${p.client.name}`,
            subject: `Did you receive your proposal, ${p.client.name.split(" ")[0]}?`,
            paragraphs: [
              `I wanted to check that my proposal for ${p.title} reached you.`,
              `You can review it, then accept or decline, from the link below.`,
            ],
            details,
            url: link,
            cta: "View proposal",
          }),
        );
      } else if (
        p.status === "VIEWED" &&
        p.viewedAt &&
        p.viewedAt <= ago(3) &&
        p.viewedAt > ago(8)
      ) {
        out.push(
          candidate({
            ...common,
            key: `proposal_followup:${p.id}`,
            type: "proposal_followup",
            label: `Proposal viewed, no answer: ${p.client.name}`,
            subject: `Any questions about your proposal?`,
            paragraphs: [
              `I noticed you had a look at the proposal for ${p.title}. I would be glad to answer any questions or adjust anything.`,
              `Simply reply to this email, or accept the proposal whenever you are ready.`,
            ],
            details,
            url: link,
            cta: "View proposal",
          }),
        );
      }
    }

    if (p.status === "ACCEPTED" && p.payments.length === 0 && p.acceptedAt) {
      const payLink = `${base}/p/${p.token}/accepted`;
      const amount = formatMoney(deposit, p.currency);
      if (p.acceptedAt <= ago(3) && p.acceptedAt > ago(10)) {
        out.push(
          candidate({
            ...common,
            key: `deposit_reminder_2:${p.id}`,
            type: "deposit_reminder_2",
            label: `Deposit still unpaid (second reminder): ${p.client.name}`,
            subject: `Your deposit is still pending`,
            paragraphs: [
              `I have not received the deposit for ${p.title} yet, so your spot is not reserved.`,
              `If you ran into a problem paying, reply to this email and I will help.`,
            ],
            details: [[`Deposit (${p.depositPercent}%)`, amount]],
            url: payLink,
            cta: "Pay deposit",
          }),
        );
      } else if (p.acceptedAt <= ago(1) && p.acceptedAt > ago(3)) {
        out.push(
          candidate({
            ...common,
            key: `deposit_reminder_1:${p.id}`,
            type: "deposit_reminder_1",
            label: `Deposit unpaid (first reminder): ${p.client.name}`,
            subject: `One step left to reserve your spot`,
            paragraphs: [
              `Thank you for accepting the proposal for ${p.title}. To reserve your spot and start the project, the ${p.depositPercent}% deposit is due.`,
              `It takes about a minute through Paystack's secure checkout.`,
            ],
            details: [[`Deposit (${p.depositPercent}%)`, amount]],
            url: payLink,
            cta: "Pay deposit",
          }),
        );
      }
    }
  }

  // ── Unpaid invoices ──
  const invoices = await db.invoice.findMany({
    where: { ...scope, status: { in: ["SENT", "OVERDUE"] }, sentAt: { gt: ago(40) } },
    include: { client: true, user: { select: ownerSelect }, proposal: { select: { title: true } } },
  });

  for (const inv of invoices) {
    if (!inv.sentAt) continue;
    const days = Math.floor((now.getTime() - inv.sentAt.getTime()) / DAY);
    const common = { userId: inv.userId, invoiceId: inv.id, owner: inv.user, client: inv.client };
    const link = `${base}/i/${inv.token}`;
    const details: [string, string][] = [
      ["Invoice", inv.number],
      ["Amount due", formatMoney(inv.amountMinor, inv.currency)],
    ];

    if (days >= 3 && days < 7) {
      out.push(
        candidate({
          ...common,
          key: `invoice_reminder_1:${inv.id}`,
          type: "invoice_reminder_1",
          label: `Invoice unpaid: ${inv.client.name} (${inv.number})`,
          subject: `Reminder: invoice ${inv.number} is due`,
          paragraphs: [
            `This is a friendly reminder that invoice ${inv.number} for ${inv.proposal.title} is awaiting payment.`,
          ],
          details,
          url: link,
          cta: "View and pay invoice",
        }),
      );
    } else if (days >= 7) {
      const week = Math.floor(days / 7);
      if (week <= 4) {
        out.push(
          candidate({
            ...common,
            key: `invoice_weekly:${inv.id}:${week}`,
            type: "invoice_weekly",
            label: `Invoice still unpaid (week ${week}): ${inv.client.name} (${inv.number})`,
            subject: `Invoice ${inv.number} is still unpaid`,
            paragraphs: [
              `Invoice ${inv.number} for ${inv.proposal.title} is still unpaid. You can pay it securely with the link below.`,
              `If you have already paid, or would like to discuss it, please reply to this email.`,
            ],
            details,
            url: link,
            cta: "View and pay invoice",
          }),
        );
      }
    }
  }

  // ── Feedback requests: 3 days after the final invoice is paid ──
  const paidInvoices = await db.invoice.findMany({
    where: {
      ...scope,
      kind: "BALANCE",
      status: "PAID",
      paidAt: { lte: ago(3), gt: ago(14) },
    },
    include: {
      client: true,
      user: { select: ownerSelect },
      proposal: {
        select: { id: true, title: true, feedback: { select: { token: true, submittedAt: true } } },
      },
    },
  });

  for (const inv of paidInvoices) {
    const fb = inv.proposal.feedback;
    if (fb?.submittedAt) continue;
    const token = fb?.token ?? newToken();
    const first = inv.client.name.split(" ")[0] || inv.client.name;
    const copy = feedbackCopy("request", { title: inv.proposal.title, first });
    const proposalId = inv.proposal.id;
    const ownerId = inv.userId;

    out.push(
      candidate({
        userId: ownerId,
        proposalId,
        owner: inv.user,
        client: inv.client,
        key: `feedback_request:${proposalId}`,
        type: "feedback_request",
        label: `Feedback request: ${inv.client.name}`,
        subject: copy.subject,
        paragraphs: copy.paragraphs,
        url: `${base}/feedback/${token}`,
        cta: copy.cta,
        prepare: async () => {
          if (fb) return;
          try {
            await db.feedback.create({ data: { userId: ownerId, proposalId, token } });
          } catch (e) {
            if (!isUniqueViolation(e)) throw e;
          }
        },
      }),
    );
  }

  // ── One feedback reminder, 5 days after the request ──
  const pendingFeedback = await db.feedback.findMany({
    where: { ...scope, submittedAt: null, requestedAt: { lte: ago(5), gt: ago(14) } },
    include: { proposal: { include: { client: true, user: { select: ownerSelect } } } },
  });

  for (const fb of pendingFeedback) {
    const p = fb.proposal;
    const first = p.client.name.split(" ")[0] || p.client.name;
    const copy = feedbackCopy("reminder", { title: p.title, first });
    out.push(
      candidate({
        userId: fb.userId,
        proposalId: p.id,
        owner: p.user,
        client: p.client,
        key: `feedback_reminder:${p.id}`,
        type: "feedback_reminder",
        label: `Feedback reminder: ${p.client.name}`,
        subject: copy.subject,
        paragraphs: copy.paragraphs,
        url: `${base}/feedback/${fb.token}`,
        cta: copy.cta,
      }),
    );
  }

  return out;
}

function sendProblem(): string | null {
  if (!canEmailClients()) {
    return "Email isn't configured (RESEND_API_KEY and EMAIL_FROM on your verified domain).";
  }
  const base = appUrl();
  if (!base) return "APP_URL is not set.";
  if (process.env.NODE_ENV === "production" && /localhost|127\.0\.0\.1/.test(base)) {
    return "APP_URL points to localhost, so links in the emails would be broken.";
  }
  return null;
}

export type ReminderItem = { label: string; to: string; subject: string };
export type ReminderRun = {
  dryRun: boolean;
  items: ReminderItem[];
  sent: number;
  failed: number;
  skipped: number;
  warning?: string;
};

/** Finds the reminders that are due. With dryRun it only lists them; otherwise it sends them (once each). */
export async function runReminders(opts: { dryRun: boolean; userId?: string }): Promise<ReminderRun> {
  const all = await collect(opts.userId);

  const existing = await db.automationRun.findMany({
    where: { dedupeKey: { in: all.map((c) => c.key) } },
    select: { dedupeKey: true },
  });
  const done = new Set(existing.map((e) => e.dedupeKey));
  const fresh = all.filter((c) => !done.has(c.key)).slice(0, MAX_PER_RUN);
  const items = fresh.map((c) => ({ label: c.label, to: c.to, subject: c.subject }));
  const problem = sendProblem() ?? undefined;

  if (opts.dryRun) {
    return { dryRun: true, items, sent: 0, failed: 0, skipped: 0, warning: problem };
  }
  if (problem) {
    return { dryRun: false, items, sent: 0, failed: 0, skipped: fresh.length, warning: problem };
  }

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const c of fresh) {
    // Claim the reminder first: if another run already took it, skip it.
    try {
      await db.automationRun.create({
        data: {
          userId: c.userId,
          proposalId: c.proposalId ?? null,
          invoiceId: c.invoiceId ?? null,
          type: c.type,
          dedupeKey: c.key,
          status: "SCHEDULED",
          scheduledAt: new Date(),
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        skipped++;
        continue;
      }
      throw e;
    }

    try {
      await c.prepare?.();
    } catch (e) {
      await db.automationRun.updateMany({
        where: { dedupeKey: c.key },
        data: { status: "FAILED", error: String(e).slice(0, 500) },
      });
      failed++;
      continue;
    }

    const res = await sendEmail({
      to: c.to,
      subject: c.subject,
      html: c.html,
      replyTo: c.replyTo,
      fromName: c.fromName,
    });

    await db.automationRun.updateMany({
      where: { dedupeKey: c.key },
      data: {
        status: res.ok ? "SENT" : "FAILED",
        sentAt: res.ok ? new Date() : null,
        error: res.ok ? null : (res.error ?? "").slice(0, 500),
      },
    });
    if (res.ok) sent++;
    else failed++;

    // Stay under the email provider's request-rate limit.
    await new Promise((r) => setTimeout(r, 600));
  }

  return { dryRun: false, items, sent, failed, skipped };
}