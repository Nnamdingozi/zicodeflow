// import "server-only";
// import { randomBytes } from "node:crypto";
// import { db } from "@/lib/db";
// import { formatMoney, splitDeposit } from "@/lib/money";
// import { MANUAL_METHODS, parseWallets } from "@/lib/crypto-wallets";
// import { escapeHtml as hEmail, layout, sendEmail } from "@/lib/email";
// import { escapeHtml as hTg, sendTelegram } from "@/lib/telegram";

// type DeclareResult = { ok: true; message: string } | { ok: false; error: string };
// const fail = (error: string): DeclareResult => ({ ok: false, error });

// type Ctx = {
//   userId: string;
//   proposalId: string;
//   invoiceId: string | null;
//   kind: "DEPOSIT" | "BALANCE";
//   currency: string;
//   amountMinor: number;
//   clientName: string;
//   clientEmail: string;
//   title: string;
//   what: string;
// };

// const ownerSelect = {
//   email: true,
//   businessName: true,
//   name: true,
//   bankInstructions: true,
//   cryptoWallets: true,
//   telegramChatId: true,
//   notifyEmail: true,
//   notifyTelegram: true,
// } as const;

// /** A client reports that they paid by bank transfer or stablecoin. The owner is told and confirms it later. */
// export async function declareManualPayment(a: {
//   token: string;
//   target: "proposal" | "invoice";
//   method: string;
//   note: string;
// }): Promise<DeclareResult> {
//   const allowed = MANUAL_METHODS.filter((m) => m !== "Other") as readonly string[];
//   if (!allowed.includes(a.method)) return fail("Please choose how you paid.");

//   let ctx: Ctx;
//   if (a.target === "invoice") {
//     const inv = await db.invoice.findUnique({
//       where: { token: a.token },
//       include: { client: true, proposal: { select: { title: true } } },
//     });
//     if (!inv || (inv.status !== "SENT" && inv.status !== "OVERDUE")) {
//       return fail("This invoice can't be paid right now.");
//     }
//     ctx = {
//       userId: inv.userId,
//       proposalId: inv.proposalId,
//       invoiceId: inv.id,
//       kind: "BALANCE",
//       currency: inv.currency,
//       amountMinor: inv.amountMinor,
//       clientName: inv.client.name,
//       clientEmail: inv.client.email,
//       title: inv.proposal.title,
//       what: `invoice ${inv.number}`,
//     };
//   } else {
//     const p = await db.proposal.findUnique({ where: { token: a.token }, include: { client: true } });
//     if (!p || p.status !== "ACCEPTED") return fail("This proposal isn't ready for payment.");
//     const paid = await db.payment.findFirst({
//       where: { proposalId: p.id, kind: "DEPOSIT", status: "SUCCESS" },
//       select: { id: true },
//     });
//     if (paid) return fail("The deposit has already been paid.");
//     ctx = {
//       userId: p.userId,
//       proposalId: p.id,
//       invoiceId: null,
//       kind: "DEPOSIT",
//       currency: p.currency,
//       amountMinor: splitDeposit(p.totalMinor, p.depositPercent).deposit,
//       clientName: p.client.name,
//       clientEmail: p.client.email,
//       title: p.title,
//       what: "the deposit",
//     };
//   }
//   if (ctx.amountMinor <= 0) return fail("The amount is zero.");

//   const owner = await db.user.findUnique({ where: { id: ctx.userId }, select: ownerSelect });
//   if (!owner) return fail("Account not found.");

//   // Only methods the owner has actually set up can be reported.
//   if (a.method === "Bank transfer") {
//     if (!owner.bankInstructions?.trim()) return fail("Bank transfer isn't available.");
//   } else {
//     const ok =
//       ctx.currency === "USD" &&
//       parseWallets(owner.cryptoWallets).wallets.some((w) => w.currency === a.method);
//     if (!ok) return fail("That payment method isn't available.");
//   }

//   const existing = await db.payment.findFirst({
//     where: {
//       proposalId: ctx.proposalId,
//       kind: ctx.kind,
//       invoiceId: ctx.invoiceId,
//       provider: "manual",
//       status: "PENDING",
//     },
//     orderBy: { createdAt: "desc" },
//   });

//   const business = owner.businessName || owner.name;
//   const message = `Thank you! ${business} has been told and will confirm once your payment arrives.`;

//   // A double click should not notify twice.
//   if (existing && Date.now() - existing.updatedAt.getTime() < 60_000) {
//     return { ok: true, message };
//   }

//   const raw = JSON.parse(
//     JSON.stringify({ note: a.note || null, declaredAt: new Date().toISOString() }),
//   );

//   if (existing) {
//     await db.payment.update({
//       where: { id: existing.id },
//       data: { channel: a.method, rawEvent: raw, amountMinor: ctx.amountMinor },
//     });
//   } else {
//     await db.payment.create({
//       data: {
//         userId: ctx.userId,
//         proposalId: ctx.proposalId,
//         invoiceId: ctx.invoiceId,
//         kind: ctx.kind,
//         status: "PENDING",
//         provider: "manual",
//         chargeCurrency: ctx.currency,
//         currency: ctx.currency,
//         amountMinor: ctx.amountMinor,
//         ngnAmountMinor: ctx.currency === "NGN" ? ctx.amountMinor : 0,
//         fxRate: "1.000000",
//         fxRateSource: "manual",
//         fxRateAt: new Date(),
//         paystackReference: `manual-${randomBytes(8).toString("hex")}`,
//         channel: a.method,
//         rawEvent: raw,
//       },
//     });
//   }

//   // Tell the owner. A failed notification must never fail the client's report.
//   const amountText = formatMoney(ctx.amountMinor, ctx.currency);
//   const tasks: Promise<unknown>[] = [];

//   if (owner.notifyTelegram && owner.telegramChatId) {
//     const lines = [
//       `<b>Payment reported</b>`,
//       "",
//       `<b>Client:</b> ${hTg(ctx.clientName.slice(0, 100))}`,
//       `<b>For:</b> ${hTg(ctx.what)} (${hTg(ctx.title.slice(0, 120))})`,
//       `<b>Amount:</b> ${hTg(amountText)}`,
//       `<b>Method:</b> ${hTg(a.method)}`,
//     ];
//     if (a.note) lines.push(`<b>Reference:</b> ${hTg(a.note.slice(0, 200))}`);
//     lines.push("", "Check that it arrived, then mark it as received on the proposal page.");
//     tasks.push(sendTelegram(owner.telegramChatId, lines.join("\n")));
//   }

//   if (owner.notifyEmail) {
//     const body = `<p style="font-size:14px;line-height:1.6"><strong>${hEmail(ctx.clientName)}</strong> says they paid <strong>${hEmail(amountText)}</strong> for ${hEmail(ctx.what)} (<em>${hEmail(ctx.title)}</em>) by <strong>${hEmail(a.method)}</strong>.</p>
//       ${a.note ? `<p style="font-size:14px;line-height:1.6">Reference: ${hEmail(a.note)}</p>` : ""}
//       <p style="font-size:14px;line-height:1.6">Check that the money arrived, then mark it as received on the proposal page in your dashboard.</p>`;
//     tasks.push(
//       sendEmail({
//         to: owner.email,
//         subject: `Payment reported: ${ctx.clientName}`,
//         html: layout("Payment reported", body),
//         replyTo: ctx.clientEmail,
//       }),
//     );
//   }

//   await Promise.allSettled(tasks);
//   return { ok: true, message };
// }


import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { formatMoney, splitDeposit } from "@/lib/money";
import { MANUAL_METHODS, parseWallets } from "@/lib/crypto-wallets";
import { escapeHtml as hEmail, layout, sendEmail } from "@/lib/email";
import { escapeHtml as hTg, sendTelegram } from "@/lib/telegram";
import { withProposalPaymentLock } from "@/server/services/payments";

type DeclareResult = { ok: true; message: string } | { ok: false; error: string };
const fail = (error: string): DeclareResult => ({ ok: false, error });
const ownerSelect = {
  email: true, businessName: true, name: true, bankAccounts: true, cryptoWallets: true,
  telegramChatId: true, notifyEmail: true, notifyTelegram: true,
} as const;
type Ctx = {
  userId: string; proposalId: string; invoiceId: string | null; kind: "DEPOSIT" | "BALANCE";
  currency: string; amountMinor: number; clientName: string; clientEmail: string; title: string; what: string;
};

/** A report from a client is only a declaration, never proof that funds arrived. */
export async function declareManualPayment(a: {
  token: string; target: "proposal" | "invoice"; method: string; note: string;
}): Promise<DeclareResult> {
  const token = a.token.trim();
  const method = a.method.trim();
  const note = a.note.trim().slice(0, 300);
  if (!token || (a.target !== "invoice" && a.target !== "proposal")) return fail("Invalid payment link.");
  const allowed = MANUAL_METHODS.filter((m) => m !== "Other") as readonly string[];
  if (!allowed.includes(method)) return fail("Please choose how you paid.");

  const proposalId = a.target === "invoice"
    ? (await db.invoice.findUnique({ where: { token }, select: { proposalId: true } }))?.proposalId
    : (await db.proposal.findUnique({ where: { token }, select: { id: true } }))?.id;
  if (!proposalId) return fail("Invalid payment link.");

  const out = await withProposalPaymentLock(proposalId, async (tx) => {
    let ctx: Ctx;
    if (a.target === "invoice") {
      const inv = await tx.invoice.findUnique({
        where: { token },
        include: { client: true, proposal: { select: { title: true } } },
      });
      if (!inv || inv.kind !== "BALANCE" || (inv.status !== "SENT" && inv.status !== "OVERDUE")) {
        return { response: fail("This invoice can't be paid right now."), notification: null };
      }
      ctx = {
        userId: inv.userId, proposalId: inv.proposalId, invoiceId: inv.id, kind: "BALANCE",
        currency: inv.currency.trim().toUpperCase(), amountMinor: inv.amountMinor,
        clientName: inv.client.name, clientEmail: inv.client.email, title: inv.proposal.title,
        what: `invoice ${inv.number}`,
      };
    } else {
      const p = await tx.proposal.findUnique({ where: { token }, include: { client: true } });
      if (!p || p.status !== "ACCEPTED") {
        return { response: fail("This proposal isn't ready for payment."), notification: null };
      }
      ctx = {
        userId: p.userId, proposalId: p.id, invoiceId: null, kind: "DEPOSIT",
        currency: p.currency.trim().toUpperCase(),
        amountMinor: splitDeposit(p.totalMinor, p.depositPercent).deposit,
        clientName: p.client.name, clientEmail: p.client.email, title: p.title, what: "the deposit",
      };
    }

    if (ctx.amountMinor <= 0) return { response: fail("The amount is zero."), notification: null };
    const scope = { proposalId: ctx.proposalId, kind: ctx.kind, invoiceId: ctx.invoiceId };

    if (await tx.payment.findFirst({ where: { ...scope, status: "SUCCESS" }, select: { id: true } })) {
      return { response: fail("This payment has already been received. Contact the business if you have sent another transfer."), notification: null };
    }
    const owner = await tx.user.findUnique({ where: { id: ctx.userId }, select: ownerSelect });
    if (!owner) return { response: fail("Account not found."), notification: null };

    if (method === "Bank transfer") {
      const accounts = owner.bankAccounts;
      const instructions = accounts && typeof accounts === "object" && !Array.isArray(accounts)
        ? accounts[ctx.currency] : null;
      if (typeof instructions !== "string" || !instructions.trim()) {
        return { response: fail(`Bank transfer isn't available for ${ctx.currency} payments.`), notification: null };
      }
    } else if (ctx.currency !== "USD" || !parseWallets(owner.cryptoWallets).wallets.some((w) => w.currency === method)) {
      return { response: fail("That payment method isn't available."), notification: null };
    }

    const existing = await tx.payment.findFirst({
      where: { ...scope, provider: "manual", status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    const business = owner.businessName || owner.name;
    const response: DeclareResult = {
      ok: true,
      message: `Thank you! ${business} has received your payment report and will confirm once the funds arrive.`,
    };
    if (existing && Date.now() - existing.updatedAt.getTime() < 60_000) {
      return { response, notification: null };
    }

    const raw = { note: note || null, declaredAt: new Date().toISOString() };
    if (existing) {
      await tx.payment.update({
        where: { id: existing.id },
        data: {
          channel: method, rawEvent: raw, amountMinor: ctx.amountMinor,
          currency: ctx.currency, chargeCurrency: ctx.currency,
          ngnAmountMinor: ctx.currency === "NGN" ? ctx.amountMinor : 0,
        },
      });
    } else {
      await tx.payment.create({
        data: {
          userId: ctx.userId, ...scope, provider: "manual", status: "PENDING",
          currency: ctx.currency, chargeCurrency: ctx.currency, amountMinor: ctx.amountMinor,
          ngnAmountMinor: ctx.currency === "NGN" ? ctx.amountMinor : 0,
          fxRate: "1.000000", fxRateSource: "manual", fxRateAt: new Date(),
          paystackReference: `manual-${randomBytes(8).toString("hex")}`, channel: method, rawEvent: raw,
        },
      });
    }
    return { response, notification: { owner, ctx } };
  });

  if (!out.notification) return out.response;
  const { owner, ctx } = out.notification;
  const amountText = formatMoney(ctx.amountMinor, ctx.currency);
  const tasks: Promise<unknown>[] = [];

  if (owner.notifyTelegram && owner.telegramChatId) {
    const lines = [
      "<b>Payment reported</b>", "",
      `<b>Client:</b> ${hTg(ctx.clientName.slice(0, 100))}`,
      `<b>For:</b> ${hTg(ctx.what)} (${hTg(ctx.title.slice(0, 120))})`,
      `<b>Amount:</b> ${hTg(amountText)}`,
      `<b>Currency:</b> ${hTg(ctx.currency)}`,
      `<b>Method:</b> ${hTg(method)}`,
    ];
    if (note) lines.push(`<b>Reference:</b> ${hTg(note.slice(0, 200))}`);
    lines.push("", "Check that the money arrived, then mark it as received on the proposal page.");
    tasks.push(sendTelegram(owner.telegramChatId, lines.join("\n")));
  }
  if (owner.notifyEmail) {
    const body = `<p style="font-size:14px;line-height:1.6"><strong>${hEmail(ctx.clientName)}</strong> says they paid <strong>${hEmail(amountText)}</strong> for ${hEmail(ctx.what)} (<em>${hEmail(ctx.title)}</em>) by <strong>${hEmail(method)}</strong>.</p>
      <p style="font-size:14px;line-height:1.6">Currency: <strong>${hEmail(ctx.currency)}</strong></p>
      ${note ? `<p style="font-size:14px;line-height:1.6">Reference: ${hEmail(note)}</p>` : ""}
      <p style="font-size:14px;line-height:1.6">Check that the money arrived, then mark it as received on the proposal page in your dashboard.</p>`;
    tasks.push(sendEmail({
      to: owner.email,
      subject: `Payment reported: ${ctx.clientName}`,
      html: layout("Payment reported", body),
      replyTo: ctx.clientEmail,
    }));
  }
  const results = await Promise.allSettled(tasks);
  for (const result of results) if (result.status === "rejected") console.error("Declaration notification failed", result.reason);
  return out.response;
}
