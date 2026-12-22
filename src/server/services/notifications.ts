import "server-only";
import { canEmailClients, escapeHtml as hEmail, layout, sendEmail } from "@/lib/email";
import { escapeHtml as hTg, sendTelegram } from "@/lib/telegram";
import { formatMoney } from "@/lib/money";

type OwnerForNotify = {
  email: string;
  businessName: string | null;
  telegramChatId: string | null;
  notifyEmail: boolean;
  notifyTelegram: boolean;
};

type SubmissionForNotify = {
  name: string;
  email: string;
  company: string | null;
  country: string | null;
  currency: string;
  websiteUrl: string | null;
  timeline: string | null;
  answers: Record<string, unknown>;
};

function show(v: unknown): string {
  if (Array.isArray(v)) return v.length ? v.join(", ") : "-";
  if (v === null || v === undefined || v === "") return "-";
  return String(v);
}

function clip(v: unknown, max: number) {
  const s = show(v);
  return s.length > max ? s.slice(0, max) + "..." : s;
}

function telegramText(s: SubmissionForNotify) {
  const a = s.answers;
  const line = (label: string, v: unknown, max = 200) =>
    `<b>${hTg(label)}:</b> ${hTg(clip(v, max))}`;
  return [
    "<b>New onboarding submission</b>",
    "",
    line("Name", s.name, 100),
    line("Email", s.email, 150),
    line("Company", s.company, 100),
    line("Country", s.country, 80),
    line("Currency", s.currency, 10),
    line("Project", a.projectType, 80),
    line("Goals", a.goals, 400),
    line("Pages", a.pages, 200),
    line("Features", a.features, 300),
    line("Other requests", a.otherFeatures, 300),
    line("Store products", a.productCount, 40),
    line("Branding", a.brandReady, 60),
    line("Content", a.contentReady, 60),
    line("Deadline", s.timeline, 60),
  ].join("\n");
}

function emailTable(s: SubmissionForNotify) {
  const a = s.answers;
  const row = (label: string, v: unknown) =>
    `<tr>
      <td style="padding:6px 12px 6px 0;vertical-align:top;color:#555;white-space:nowrap">${hEmail(label)}</td>
      <td style="padding:6px 0;vertical-align:top">${hEmail(show(v)).replace(/\r?\n/g, "<br>")}</td>
    </tr>`;
  return `<table style="border-collapse:collapse;font-size:14px">
    ${row("Name", s.name)}
    ${row("Email", s.email)}
    ${row("Company", s.company)}
    ${row("Country", s.country)}
    ${row("Currency", s.currency)}
    ${row("Current website", s.websiteUrl)}
    ${row("Project type", a.projectType)}
    ${row("Goals", a.goals)}
    ${row("Pages", a.pages)}
    ${row("Features", a.features)}
    ${row("Other requests", a.otherFeatures)}
    ${row("Store products", a.productCount)}
    ${row("Squarespace plan", a.squarespacePlan)}
    ${row("Branding", a.brandReady)}
    ${row("Content", a.contentReady)}
    ${row("Inspiration", a.inspiration)}
    ${row("Launch deadline", s.timeline)}
    ${row("Notes", a.notes)}
  </table>`;
}

export async function notifyNewSubmission(args: {
  owner: OwnerForNotify;
  submission: SubmissionForNotify;
}) {
  const { owner, submission: s } = args;
  const tasks: Promise<unknown>[] = [];

  console.log("DEBUG notify start:", {
    notifyTelegram: owner.notifyTelegram,
    hasChatId: Boolean(owner.telegramChatId),
    notifyEmail: owner.notifyEmail,
  });


  // 1. Telegram to the owner (if connected and switched on)
  if (owner.notifyTelegram && owner.telegramChatId) {
    tasks.push(sendTelegram(owner.telegramChatId, telegramText(s)));
  }

  // 2. Email to the owner (reply-to is the client)
  if (owner.notifyEmail) {
    tasks.push(
      sendEmail({
        to: owner.email,
        subject: `New onboarding: ${s.name}${s.company ? ` (${s.company})` : ""}`,
        html: layout("New onboarding submission", emailTable(s)),
        replyTo: s.email,
      }),
    );
  }

  // 3. Confirmation to the client (only once a sending domain is verified)
  if (canEmailClients()) {
    const first = s.name.split(" ")[0] || s.name;
    const biz = owner.businessName || "our team";
    tasks.push(
      sendEmail({
        to: s.email,
        subject: `We received your details, ${first}`,
        html: layout(
          `Thank you, ${first}`,
          `<p style="font-size:14px;line-height:1.6">Thanks for sharing your project details with ${hEmail(biz)}.
          We are reviewing your answers and will send you a proposal soon.</p>
          <p style="font-size:14px;line-height:1.6">If you have anything to add, simply reply to this email.</p>`,
        ),
        replyTo: owner.email,
      }),
    );
  }

  // One channel failing must never stop the others.
  const results = await Promise.allSettled(tasks);
  console.log("DEBUG notify results:", tasks.length, JSON.stringify(results));
}

export async function notifyOwnerProposalEvent(args: {
  owner: OwnerForNotify;
  event: "accepted" | "declined";
  proposalTitle: string;
  clientName: string;
  clientEmail: string;
  detail?: string;
}) {
  const { owner, event, proposalTitle, clientName, clientEmail, detail } = args;
  const heading = event === "accepted" ? "Proposal accepted" : "Proposal declined";
  const tasks: Promise<unknown>[] = [];

  if (owner.notifyTelegram && owner.telegramChatId) {
    const lines = [
      `<b>${hTg(heading)}</b>`,
      "",
      `<b>Client:</b> ${hTg(clip(clientName, 100))}`,
      `<b>Proposal:</b> ${hTg(clip(proposalTitle, 150))}`,
    ];
    if (detail) lines.push(`<b>Reason:</b> ${hTg(clip(detail, 600))}`);
    tasks.push(sendTelegram(owner.telegramChatId, lines.join("\n")));
  }

  if (owner.notifyEmail) {
    const body = `<p style="font-size:14px;line-height:1.6">
      <strong>${hEmail(clientName)}</strong> ${event === "accepted" ? "accepted" : "declined"}
      <em>${hEmail(proposalTitle)}</em>.</p>
      ${detail ? `<p style="font-size:14px;line-height:1.6"><strong>Reason:</strong> ${hEmail(detail).replace(/\r?\n/g, "<br>")}</p>` : ""}`;
    tasks.push(
      sendEmail({
        to: owner.email,
        subject: `${heading}: ${clientName}`,
        html: layout(heading, body),
        replyTo: clientEmail,
      }),
    );
  }

  await Promise.allSettled(tasks);
}

export async function notifyDepositPaid(args: {
  owner: OwnerForNotify;
  kind: "DEPOSIT" | "BALANCE";
  clientName: string;
  clientEmail: string;
  proposalTitle: string;
  currency: string;
  amountMinor: number;
  ngnAmountMinor: number;
  channel: string | null;
  duplicate: boolean;
}) {
  const { owner, kind, clientName, clientEmail, proposalTitle, currency, amountMinor, ngnAmountMinor, channel, duplicate } = args;

  const label = kind === "BALANCE" ? "Final payment" : "Deposit";
  const charged = formatMoney(ngnAmountMinor, "NGN");
  const amountText =
    currency === "NGN" ? charged : `${formatMoney(amountMinor, currency)} (charged ${charged})`;
  const heading = duplicate
    ? `Duplicate ${label.toLowerCase()} received (refund needed)`
    : `${label} received`;
  const tasks: Promise<unknown>[] = [];

  if (owner.notifyTelegram && owner.telegramChatId) {
    const lines = [
      `<b>${hTg(heading)}</b>`,
      "",
      `<b>Client:</b> ${hTg(clip(clientName, 100))}`,
      `<b>Proposal:</b> ${hTg(clip(proposalTitle, 150))}`,
      `<b>Amount:</b> ${hTg(amountText)}`,
    ];
    if (channel) lines.push(`<b>Paid by:</b> ${hTg(channel)}`);
    tasks.push(sendTelegram(owner.telegramChatId, lines.join("\n")));
  }

  if (owner.notifyEmail) {
    const body = `<p style="font-size:14px;line-height:1.6">
      <strong>${hEmail(clientName)}</strong> paid <strong>${hEmail(amountText)}</strong> for
      <em>${hEmail(proposalTitle)}</em>${channel ? ` (${hEmail(channel)})` : ""}.</p>
      ${duplicate ? `<p style="font-size:14px;line-height:1.6;color:#b91c1c">This payment was already made before. Refund this one from your Paystack dashboard.</p>` : ""}`;
    tasks.push(
      sendEmail({
        to: owner.email,
        subject: `${heading}: ${clientName}`,
        html: layout(heading, body),
        replyTo: clientEmail,
      }),
    );
  }

  if (!duplicate && canEmailClients()) {
    const first = clientName.split(" ")[0] || clientName;
    const clientBody =
      kind === "BALANCE"
        ? `<p style="font-size:14px;line-height:1.6">Thank you! We received your final payment of ${hEmail(amountText)} for <em>${hEmail(proposalTitle)}</em>. Your project is now fully paid.</p>
          <p style="font-size:14px;line-height:1.6">If you need anything, simply reply to this email.</p>`
        : `<p style="font-size:14px;line-height:1.6">We received your deposit of ${hEmail(amountText)} for <em>${hEmail(proposalTitle)}</em>.</p>
          <p style="font-size:14px;line-height:1.6">Next, I will be in touch to start onboarding. If you have any questions in the meantime, simply reply to this email.</p>`;
    tasks.push(
      sendEmail({
        to: clientEmail,
        subject: kind === "BALANCE" ? "We received your final payment" : "We received your deposit",
        html: layout(`Thank you, ${first}`, clientBody),
        replyTo: owner.email,
      }),
    );
  }

  await Promise.allSettled(tasks);
}
export async function notifyFeedbackReceived(args: {
  owner: OwnerForNotify;
  clientName: string;
  proposalTitle: string;
  rating: number;
  comment: string;
  canPublish: boolean;
}) {
  const { owner, clientName, proposalTitle, rating, comment, canPublish } = args;
  const tasks: Promise<unknown>[] = [];

  if (owner.notifyTelegram && owner.telegramChatId) {
    const lines = [
      `<b>New feedback received</b>`,
      "",
      `<b>Client:</b> ${hTg(clip(clientName, 100))}`,
      `<b>Project:</b> ${hTg(clip(proposalTitle, 150))}`,
      `<b>Rating:</b> ${rating}/5`,
    ];
    if (comment) lines.push(`<b>Comment:</b> ${hTg(clip(comment, 600))}`);
    lines.push(`<b>Testimonial OK:</b> ${canPublish ? "yes" : "no"}`);
    tasks.push(sendTelegram(owner.telegramChatId, lines.join("\n")));
  }

  if (owner.notifyEmail) {
    const body = `<p style="font-size:14px;line-height:1.6"><strong>${hEmail(clientName)}</strong> rated <em>${hEmail(proposalTitle)}</em> <strong>${rating}/5</strong>.</p>
      ${comment ? `<p style="font-size:14px;line-height:1.6">${hEmail(comment).replace(/\r?\n/g, "<br>")}</p>` : ""}
      <p style="font-size:14px;line-height:1.6">Permission to quote as a testimonial: <strong>${canPublish ? "yes" : "no"}</strong></p>`;
    tasks.push(
      sendEmail({
        to: owner.email,
        subject: `New feedback: ${rating}/5 from ${clientName}`,
        html: layout("New feedback received", body),
      }),
    );
  }

  await Promise.allSettled(tasks);
}