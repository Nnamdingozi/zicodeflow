// import "server-only";

// import {
//   canEmailClients,
//   ctaButton,
//   escapeHtml as hEmail,
//   layout,
//   sendEmail,
// } from "@/lib/email";

// import {
//   escapeHtml as hTg,
//   sendTelegram,
// } from "@/lib/telegram";

// import { formatMoney } from "@/lib/money";
// import { SUPPORT_DAYS } from "@/lib/invoice";
// import { providerName } from "@/lib/payment-provider";

// type Owner = {
//   email: string;
//   businessName: string | null;
//   telegramChatId: string | null;
//   notifyEmail: boolean;
//   notifyTelegram: boolean;
// };

// const dateLong = (d: Date) =>
//   d.toLocaleDateString("en-GB", {
//     day: "numeric",
//     month: "long",
//     year: "numeric",
//   });

// const clip = (s: string, n: number) =>
//   s.length > n ? s.slice(0, n) + "..." : s;

// export async function notifyPaymentReceived(a: {
//   owner: Owner;
//   replyTo: string;
//   kind: "DEPOSIT" | "BALANCE";
//   clientName: string;
//   clientEmail: string;
//   proposalTitle: string;
//   currency: string;
//   amountMinor: number;
//   chargeCurrency: string;
//   ngnAmountMinor: number;
//   channel: string | null;
//   provider: string;
//   duplicate: boolean;
//   supportUntil: Date | null;
//   feedbackUrl: string | null;
// }) {
//   const label =
//     a.kind === "BALANCE" ? "Final payment" : "Deposit";

//   const currency = a.currency.trim().toUpperCase();
//   const chargeCurrency = a.chargeCurrency.trim().toUpperCase();
//   const provider = a.provider.trim().toLowerCase();

//   const paymentProvider = providerName(provider);

//   // Original proposal or invoice amount.
//   const quoted = formatMoney(a.amountMinor, currency);

//   // Only show NGN conversion when the customer was
//   // actually charged in NGN for a foreign currency quote.
//   const amountText =
//     currency !== chargeCurrency &&
//     chargeCurrency === "NGN" &&
//     a.ngnAmountMinor > 0
//       ? `${quoted} (charged ${formatMoney(
//           a.ngnAmountMinor,
//           "NGN",
//         )})`
//       : quoted;

//   const heading = a.duplicate
//     ? `Duplicate ${label.toLowerCase()} received (refund needed)`
//     : `${label} received`;

//   const refundInstruction =
//     provider === "manual"
//       ? "Verify the duplicate payment and arrange a refund through the original payment method."
//       : provider === "flutterwave" || provider === "paystack"
//         ? `Verify the duplicate transaction and process the refund through your ${paymentProvider} dashboard.`
//         : "Verify the duplicate transaction and arrange a refund through the original payment provider.";

//   const tasks: Promise<unknown>[] = [];

//   // --------------------------------------------------
//   // 1. Telegram notification to the owner
//   // --------------------------------------------------

//   if (a.owner.notifyTelegram && a.owner.telegramChatId) {
//     const lines = [
//       `<b>${hTg(heading)}</b>`,
//       "",
//       `<b>Client:</b> ${hTg(clip(a.clientName, 100))}`,
//       `<b>Proposal:</b> ${hTg(clip(a.proposalTitle, 150))}`,
//       `<b>Amount:</b> ${hTg(amountText)}`,
//       `<b>Paid via:</b> ${hTg(paymentProvider)}${
//         a.channel ? ` (${hTg(a.channel)})` : ""
//       }`,
//     ];

//     if (a.duplicate) {
//       lines.push("", hTg(refundInstruction));
//     }

//     tasks.push(
//       sendTelegram(
//         a.owner.telegramChatId,
//         lines.join("\n"),
//       ),
//     );
//   }

//   // --------------------------------------------------
//   // 2. Email notification to the owner
//   // --------------------------------------------------

//   if (a.owner.notifyEmail) {
//     const body = `
//       <p style="font-size:14px;line-height:1.6">
//         <strong>${hEmail(a.clientName)}</strong>
//         paid <strong>${hEmail(amountText)}</strong> for
//         <em>${hEmail(a.proposalTitle)}</em>
//         via ${hEmail(paymentProvider)}${
//           a.channel ? ` (${hEmail(a.channel)})` : ""
//         }.
//       </p>

//       ${
//         a.duplicate
//           ? `<p style="font-size:14px;line-height:1.6;color:#b91c1c">
//               ${hEmail(refundInstruction)}
//             </p>`
//           : ""
//       }
//     `;

//     tasks.push(
//       sendEmail({
//         to: a.owner.email,
//         subject: `${heading}: ${a.clientName}`,
//         html: layout(heading, body),
//         replyTo: a.clientEmail,
//       }),
//     );
//   }

//   // --------------------------------------------------
//   // 3. Payment confirmation email to the client
//   // --------------------------------------------------

//   // Do not send another confirmation for duplicate payments.
//   if (!a.duplicate && canEmailClients()) {
//     const first =
//       a.clientName.split(" ")[0] || a.clientName;

//     const business = a.owner.businessName || undefined;

//     // Final balance payment.
//     if (a.kind === "BALANCE") {
//       const badge = `
//         <p style="margin:0 0 16px">
//           <span style="
//             display:inline-block;
//             background:#15803d;
//             color:#fff;
//             padding:6px 14px;
//             border-radius:999px;
//             font-size:12px;
//             letter-spacing:.06em;
//             font-weight:bold
//           ">
//             PAID IN FULL
//           </span>
//         </p>
//       `;

//       const support = a.supportUntil
//         ? `
//           <div style="
//             border:1px solid #d1d5db;
//             border-radius:8px;
//             padding:14px 16px;
//             margin:16px 0
//           ">
//             <p style="margin:0;font-size:14px;line-height:1.6">
//               <strong>
//                 Your ${SUPPORT_DAYS} days of free email support
//               </strong>
//             </p>

//             <p style="margin:6px 0 0;font-size:14px;line-height:1.6">
//               Support is active until
//               ${hEmail(dateLong(a.supportUntil))}.
//               If anything on your website needs attention,
//               simply reply to this email.
//             </p>
//           </div>
//         `
//         : "";

//       const feedback = a.feedbackUrl
//         ? `
//           <p style="font-size:14px;line-height:1.6">
//             If you have a minute, I would love to hear
//             how the project went:
//           </p>

//           ${ctaButton(a.feedbackUrl, "Share your feedback")}
//         `
//         : "";

//       const body = `
//         ${badge}

//         <p style="font-size:14px;line-height:1.6">
//           Thank you, ${hEmail(first)}!
//           We received your final payment of
//           <strong>${hEmail(amountText)}</strong>
//           for <em>${hEmail(a.proposalTitle)}</em>.
//           Your project is now fully paid.
//         </p>

//         ${support}
//         ${feedback}
//       `;

//       tasks.push(
//         sendEmail({
//           to: a.clientEmail,
//           subject: "Paid in full: thank you!",
//           html: layout(`Thank you, ${first}`, body),
//           replyTo: a.replyTo,
//           fromName: business,
//         }),
//       );
//     } else {
//       // Deposit payment.
//       const body = `
//         <p style="font-size:14px;line-height:1.6">
//           We received your deposit of
//           <strong>${hEmail(amountText)}</strong>
//           for <em>${hEmail(a.proposalTitle)}</em>.
//         </p>

//         <p style="font-size:14px;line-height:1.6">
//           Next, I will be in touch to start onboarding.
//           If you have any questions in the meantime,
//           simply reply to this email.
//         </p>
//       `;

//       tasks.push(
//         sendEmail({
//           to: a.clientEmail,
//           subject: "We received your deposit",
//           html: layout(`Thank you, ${first}`, body),
//           replyTo: a.replyTo,
//           fromName: business,
//         }),
//       );
//     }
//   }

//   // A failed notification must not prevent other
//   // notification channels from completing.
//   const results = await Promise.allSettled(tasks);

//   for (const result of results) {
//     if (result.status === "rejected") {
//       console.error(
//         "Payment notification failed:",
//         result.reason,
//       );
//     }
//   }
// }


import "server-only";

import {
  canEmailClients,
  ctaButton,
  escapeHtml as hEmail,
  layout,
  sendEmail,
} from "@/lib/email";

import {
  escapeHtml as hTg,
  sendTelegram,
} from "@/lib/telegram";

import { formatMoney } from "@/lib/money";
import { SUPPORT_DAYS } from "@/lib/invoice";
import { providerName } from "@/lib/payment-provider";

type Owner = {
  email: string;
  businessName: string | null;
  telegramChatId: string | null;
  notifyEmail: boolean;
  notifyTelegram: boolean;
};

const dateLong = (d: Date) =>
  d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const clip = (s: string, n: number) =>
  s.length > n ? s.slice(0, n) + "..." : s;

export async function notifyPaymentReceived(a: {
  owner: Owner;
  replyTo: string;
  kind: "DEPOSIT" | "BALANCE";
  clientName: string;
  clientEmail: string;
  proposalTitle: string;
  currency: string;
  amountMinor: number;
  chargeCurrency: string;
  ngnAmountMinor: number;
  channel: string | null;
  provider: string;
  duplicate: boolean;
  supportUntil: Date | null;
  feedbackUrl: string | null;
}) {
  const label =
    a.kind === "BALANCE" ? "Final payment" : "Deposit";

  const currency = a.currency.trim().toUpperCase();
  const chargeCurrency = a.chargeCurrency.trim().toUpperCase();
  const provider = a.provider.trim().toLowerCase();

  const paymentProvider = providerName(provider);

  // Original proposal or invoice amount.
  const quoted = formatMoney(a.amountMinor, currency);

  // Only show NGN conversion when the customer was
  // actually charged in NGN for a foreign currency quote.
  const amountText =
    currency !== chargeCurrency &&
    chargeCurrency === "NGN" &&
    a.ngnAmountMinor > 0
      ? `${quoted} (charged ${formatMoney(
          a.ngnAmountMinor,
          "NGN",
        )})`
      : quoted;

  const heading = a.duplicate
    ? `Duplicate ${label.toLowerCase()} received (refund needed)`
    : `${label} received`;

  const refundInstruction =
    provider === "manual"
      ? "Verify the duplicate payment and arrange a refund through the original payment method."
      : provider === "flutterwave" || provider === "paystack"
        ? `Verify the duplicate transaction and process the refund through your ${paymentProvider} dashboard.`
        : "Verify the duplicate transaction and arrange a refund through the original payment provider.";

  const tasks: Promise<unknown>[] = [];

  // --------------------------------------------------
  // 1. Telegram notification to the owner
  // --------------------------------------------------

  if (a.owner.notifyTelegram && a.owner.telegramChatId) {
    const lines = [
      `<b>${hTg(heading)}</b>`,
      "",
      `<b>Client:</b> ${hTg(clip(a.clientName, 100))}`,
      `<b>Proposal:</b> ${hTg(clip(a.proposalTitle, 150))}`,
      `<b>Amount:</b> ${hTg(amountText)}`,
      `<b>Paid via:</b> ${hTg(paymentProvider)}${
        a.channel ? ` (${hTg(a.channel)})` : ""
      }`,
    ];

    if (a.duplicate) {
      lines.push("", hTg(refundInstruction));
    }

    tasks.push(
      sendTelegram(
        a.owner.telegramChatId,
        lines.join("\n"),
      ),
    );
  }

  // --------------------------------------------------
  // 2. Email notification to the owner
  // --------------------------------------------------

  if (a.owner.notifyEmail) {
    const body = `
      <p style="font-size:14px;line-height:1.6">
        <strong>${hEmail(a.clientName)}</strong>
        paid <strong>${hEmail(amountText)}</strong> for
        <em>${hEmail(a.proposalTitle)}</em>
        via ${hEmail(paymentProvider)}${
          a.channel ? ` (${hEmail(a.channel)})` : ""
        }.
      </p>

      ${
        a.duplicate
          ? `<p style="font-size:14px;line-height:1.6;color:#b91c1c">
              ${hEmail(refundInstruction)}
            </p>`
          : ""
      }
    `;

    tasks.push(
      sendEmail({
        to: a.owner.email,
        subject: `${heading}: ${a.clientName}`,
        html: layout(heading, body),
        replyTo: a.clientEmail,
      }),
    );
  }

  // --------------------------------------------------
  // 3. Payment confirmation email to the client
  // --------------------------------------------------

  // Do not send another confirmation for duplicate payments.
  if (!a.duplicate && canEmailClients()) {
    const first =
      a.clientName.split(" ")[0] || a.clientName;

    const business = a.owner.businessName || undefined;

    // Final balance payment.
    if (a.kind === "BALANCE") {
      const badge = `
        <p style="margin:0 0 16px">
          <span style="
            display:inline-block;
            background:#15803d;
            color:#fff;
            padding:6px 14px;
            border-radius:999px;
            font-size:12px;
            letter-spacing:.06em;
            font-weight:bold
          ">
            PAID IN FULL
          </span>
        </p>
      `;

      const support = a.supportUntil
        ? `
          <div style="
            border:1px solid #d1d5db;
            border-radius:8px;
            padding:14px 16px;
            margin:16px 0
          ">
            <p style="margin:0;font-size:14px;line-height:1.6">
              <strong>
                Your ${SUPPORT_DAYS} days of free email support
              </strong>
            </p>

            <p style="margin:6px 0 0;font-size:14px;line-height:1.6">
              Support is active until
              ${hEmail(dateLong(a.supportUntil))}.
              If anything on your website needs attention,
              simply reply to this email.
            </p>
          </div>
        `
        : "";

      const feedback = a.feedbackUrl
        ? `
          <p style="font-size:14px;line-height:1.6">
            If you have a minute, I would love to hear
            how the project went:
          </p>

          ${ctaButton(a.feedbackUrl, "Share your feedback")}
        `
        : "";

      const body = `
        ${badge}

        <p style="font-size:14px;line-height:1.6">
          Thank you, ${hEmail(first)}!
          We received your final payment of
          <strong>${hEmail(amountText)}</strong>
          for <em>${hEmail(a.proposalTitle)}</em>.
          Your project is now fully paid.
        </p>

        ${support}
        ${feedback}
      `;

      tasks.push(
        sendEmail({
          to: a.clientEmail,
          subject: "Paid in full: thank you!",
          html: layout(`Thank you, ${first}`, body),
          replyTo: a.replyTo,
          fromName: business,
        }),
      );
    } else {
      // Deposit payment.
      const body = `
        <p style="font-size:14px;line-height:1.6">
          We received your deposit of
          <strong>${hEmail(amountText)}</strong>
          for <em>${hEmail(a.proposalTitle)}</em>.
        </p>

        <p style="font-size:14px;line-height:1.6">
          Next, I will be in touch to start onboarding.
          If you have any questions in the meantime,
          simply reply to this email.
        </p>
      `;

      tasks.push(
        sendEmail({
          to: a.clientEmail,
          subject: "We received your deposit",
          html: layout(`Thank you, ${first}`, body),
          replyTo: a.replyTo,
          fromName: business,
        }),
      );
    }
  }

  // A failed notification must not prevent other
  // notification channels from completing.
  const results = await Promise.allSettled(tasks);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(
        "Payment notification failed:",
        result.reason,
      );
    }
  }
}