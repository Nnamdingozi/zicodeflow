// import { notFound } from "next/navigation";
// import { db } from "@/lib/db";
// import { formatMoney } from "@/lib/money";
// import { invoiceDisplayStatus, SUPPORT_DAYS } from "@/lib/invoice";
// import { contactEmails } from "@/lib/contact";
// import { parseWallets } from "@/lib/crypto-wallets";
// import { chargedInNaira, providerFor, providerName } from "@/lib/payment-provider";
// import { PaymentMethodPicker } from "@/components/payment-method-picker";

// export const instant = false;

// export const metadata = { title: "Invoice", robots: { index: false, follow: false } };

// const DAY = 24 * 60 * 60 * 1000;

// const dateLong = (d: Date) =>
//   d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// const BADGE: Record<string, string> = {
//   DUE: "border-gray-300 text-gray-700",
//   OVERDUE: "border-red-300 bg-red-50 text-red-700",
//   PAID: "border-green-300 bg-green-50 text-green-800",
//   VOID: "border-gray-300 bg-gray-100 text-gray-500",
//   DRAFT: "border-gray-300 text-gray-500",
// };

// export default async function PublicInvoicePage({
//   params,
//   searchParams,
// }: {
//   params: Promise<{ token: string }>;
//   searchParams: Promise<{ error?: string }>;
// }) {
//   const { token } = await params;
//   const { error } = await searchParams;

//   const inv = await db.invoice.findUnique({
//     where: { token },
//     include: {
//       client: true,
//       user: {
//         select: {
//           email: true,
//           publicEmail: true,
//           secondaryEmail: true,
//           businessName: true,
//           name: true,
//           bankInstructions: true,
//           cryptoWallets: true,
//         },
//       },
//       proposal: true,
//       payments: { where: { status: "SUCCESS" }, orderBy: { paidAt: "desc" }, take: 1 },
//     },
//   });
//   if (!inv || inv.status === "DRAFT") notFound();

//   const reported = await db.payment.findFirst({
//     where: { invoiceId: inv.id, provider: "manual", status: "PENDING" },
//     orderBy: { createdAt: "desc" },
//     select: { channel: true },
//   });

//   const status = invoiceDisplayStatus(inv.status, inv.dueDate);
//   const money = (n: number) => formatMoney(n, inv.currency);
//   const paid = inv.payments[0];
//   const business = inv.user.businessName || inv.user.name;
//   const emails = contactEmails(inv.user);
//   const depositPart = inv.proposal.totalMinor - inv.amountMinor;
//   const payable = status === "DUE" || status === "OVERDUE";
//   const naira = chargedInNaira(inv.currency);
//   const supportUntil = inv.paidAt ? new Date(inv.paidAt.getTime() + SUPPORT_DAYS * DAY) : null;
//   const wallets = inv.currency === "USD" ? parseWallets(inv.user.cryptoWallets).wallets : [];
//   const provider = providerName(providerFor(inv.currency));

//   const cardNote =
//     `You will be taken to ${provider}'s secure checkout. Card payments (including virtual cards) and the other options offered there appear on that page.` +
//     (inv.currency !== "NGN" && naira
//       ? " Payments are processed in Nigerian naira at the current exchange rate, and the checkout shows the exact naira amount before you confirm."
//       : "") +
//     (inv.currency !== "NGN" && !naira
//       ? ` You will pay in ${inv.currency}. If your card is in a different currency, your bank may apply its own conversion.`
//       : "");

//   return (
//     <main className="mx-auto max-w-2xl px-6 py-10 text-gray-900">
//       <div className="flex items-start justify-between gap-4">
//         <div>
//           <p className="text-sm uppercase tracking-wide text-gray-500">Invoice</p>
//           <h1 className="mt-1 text-3xl font-semibold">{inv.number}</h1>
//         </div>
//         <span className={`rounded-full border px-3 py-1 text-xs font-medium ${BADGE[status]}`}>
//           {status === "DUE" ? "Due" : status[0] + status.slice(1).toLowerCase()}
//         </span>
//       </div>

//       <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
//         <div>
//           <p className="text-gray-500">From</p>
//           <p className="font-medium">{business}</p>
//           {emails.map((e) => (
//             <p key={e}>
//               <a href={`mailto:${e}`} className="underline">
//                 {e}
//               </a>
//             </p>
//           ))}
//         </div>
//         <div>
//           <p className="text-gray-500">Billed to</p>
//           <p className="font-medium">{inv.client.name}</p>
//           <p>{inv.client.email}</p>
//         </div>
//         <div>
//           <p className="text-gray-500">Issued</p>
//           <p>{dateLong(inv.sentAt ?? inv.createdAt)}</p>
//         </div>
//         <div>
//           <p className="text-gray-500">Due</p>
//           <p>{inv.dueDate ? dateLong(inv.dueDate) : "On receipt"}</p>
//         </div>
//       </div>

//       <section className="mt-8">
//         <h2 className="mb-3 border-b pb-2 text-lg font-semibold">{inv.proposal.title}</h2>
//         <table className="w-full text-sm">
//           <tbody>
//             <tr className="border-b">
//               <td className="py-3">Project total</td>
//               <td className="py-3 text-right">{money(inv.proposal.totalMinor)}</td>
//             </tr>
//             <tr className="border-b">
//               <td className="py-3">Deposit already paid ({inv.proposal.depositPercent}%)</td>
//               <td className="py-3 text-right">−{money(depositPart)}</td>
//             </tr>
//             <tr>
//               <td className="pt-4 font-semibold">Balance due</td>
//               <td className="pt-4 text-right text-xl font-semibold">{money(inv.amountMinor)}</td>
//             </tr>
//           </tbody>
//         </table>
//       </section>

//       {status === "PAID" && (
//         <div className="mt-8 rounded-lg border border-green-200 bg-green-50 p-5">
//           <span className="inline-block rounded-full bg-green-700 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white">
//             Paid in full
//           </span>
//           <p className="mt-3 font-medium text-green-900">Thank you!</p>
//           <p className="mt-1 text-sm text-gray-700">
//             {inv.paidAt ? `Received on ${dateLong(inv.paidAt)}. ` : ""}
//             {paid && paid.chargeCurrency === "NGN" && paid.currency !== "NGN"
//               ? `Charged as ${formatMoney(paid.ngnAmountMinor, "NGN")} through ${providerName(paid.provider)}.`
//               : ""}
//           </p>
//           {supportUntil && (
//             <p className="mt-3 text-sm text-gray-700">
//               Your {SUPPORT_DAYS} days of free email support run until {dateLong(supportUntil)}.
//               Email {emails.join(" or ")} any time.
//             </p>
//           )}
//         </div>
//       )}

//       {status === "VOID" && (
//         <div className="mt-8 rounded-lg border bg-gray-50 p-5 text-sm text-gray-700">
//           This invoice has been cancelled. Please contact {business} at {emails.join(" or ")} if you
//           have any questions.
//         </div>
//       )}

//       {payable && (
//         <div className="mt-8 rounded-lg border p-5">
//           {status === "OVERDUE" && (
//             <p className="mb-3 text-sm font-medium text-red-700">
//               This invoice is past its due date. You can still pay it below.
//             </p>
//           )}
//           {error && (
//             <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
//               We couldn&apos;t start the payment just now. Please try again in a moment, or contact{" "}
//               {emails.join(" or ")}.
//             </p>
//           )}
//           {process.env.NODE_ENV !== "production" && error && error !== "1" && (
//             <p className="mb-3 break-words rounded-md bg-yellow-50 p-3 text-xs text-gray-700">
//               Debug (local only): {error}
//             </p>
//           )}
//           {reported && (
//             <p className="mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
//               You told us you paid by {reported.channel}. {business} will confirm once it arrives.
//             </p>
//           )}

//           <PaymentMethodPicker
//             token={token}
//             target="invoice"
//             payAction={`/i/${token}/pay`}
//             amountText={money(inv.amountMinor)}
//             reference={inv.number}
//             providerLabel={provider}
//             cardNote={cardNote}
//             bankInstructions={inv.user.bankInstructions}
//             wallets={wallets}
//             contactEmails={emails}
//           />
//         </div>
//       )}

//       {inv.currency !== "NGN" && naira && (
//         <p className="mt-4 text-xs text-gray-400">
//           Exchange rates by{" "}
//           <a href="https://www.exchangerate-api.com" className="underline">
//             Exchange Rate API
//           </a>
//           .
//         </p>
//       )}
//     </main>
//   );
// }



import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import {
  invoiceDisplayStatus,
  SUPPORT_DAYS,
} from "@/lib/invoice";
import { contactEmails } from "@/lib/contact";
import { parseWallets } from "@/lib/crypto-wallets";
import {
  chargedInNaira,
  providerFor,
  providerName,
} from "@/lib/payment-provider";
import { PaymentMethodPicker } from "@/components/payment-method-picker";
import { PublicHeader } from "@/components/public-header";

export const instant = false;

export const metadata = {
  title: "Invoice",
  robots: { index: false, follow: false },
};

const DAY = 24 * 60 * 60 * 1000;

const dateLong = (d: Date) =>
  d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const BADGE: Record<string, string> = {
  DUE: "border-gray-300 text-gray-700",
  OVERDUE: "border-red-300 bg-red-50 text-red-700",
  PAID: "border-green-300 bg-green-50 text-green-800",
  VOID: "border-gray-300 bg-gray-100 text-gray-500",
  DRAFT: "border-gray-300 text-gray-500",
};

export default async function PublicInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;

  const inv = await db.invoice.findUnique({
    where: { token },
    include: {
      client: true,
      user: {
        select: {
          email: true,
          publicEmail: true,
          secondaryEmail: true,
          businessName: true,
          name: true,
          bankAccounts: true,
          cryptoWallets: true,
        },
      },
      proposal: true,
      payments: {
        where: { status: "SUCCESS" },
        orderBy: { paidAt: "desc" },
        take: 1,
      },
    },
  });

  if (!inv || inv.status === "DRAFT") {
    notFound();
  }

  const reported = await db.payment.findFirst({
    where: {
      invoiceId: inv.id,
      provider: "manual",
      status: "PENDING",
    },
    orderBy: { createdAt: "desc" },
    select: { channel: true },
  });

  const status = invoiceDisplayStatus(
    inv.status,
    inv.dueDate,
  );

  const money = (n: number) =>
    formatMoney(n, inv.currency);

  const paid = inv.payments[0];
  const business = inv.user.businessName || inv.user.name;
  const emails = contactEmails(inv.user);

  const depositPart =
    inv.proposal.totalMinor - inv.amountMinor;

  const payable =
    status === "DUE" || status === "OVERDUE";

  const currency = inv.currency.trim().toUpperCase();

  const naira = chargedInNaira(inv.currency);

  const supportUntil = inv.paidAt
    ? new Date(
        inv.paidAt.getTime() + SUPPORT_DAYS * DAY,
      )
    : null;

  const provider = providerName(
    providerFor(inv.currency),
  );

  // Retrieve only the bank account matching the invoice currency.
  const bankAccounts = inv.user.bankAccounts;

  let bankInstructions: string | null = null;

  if (
    bankAccounts &&
    typeof bankAccounts === "object" &&
    !Array.isArray(bankAccounts)
  ) {
    const instructions = bankAccounts[currency];

    if (
      typeof instructions === "string" &&
      instructions.trim()
    ) {
      bankInstructions = instructions.trim();
    }
  }

  // Stablecoin payments are available only for USD invoices.
  const wallets =
    currency === "USD"
      ? parseWallets(inv.user.cryptoWallets).wallets
      : [];

  const cardNote =
    `You will be taken to ${provider}'s secure checkout. Card payments (including virtual cards) and the other options offered there appear on that page.` +
    (inv.currency !== "NGN" && naira
      ? " Payments are processed in Nigerian naira at the current exchange rate, and the checkout shows the exact naira amount before you confirm."
      : "") +
    (inv.currency !== "NGN" && !naira
      ? ` You will pay in ${inv.currency}. If your card is in a different currency, your bank may apply its own conversion.`
      : "");

  return (
    <main className="mx-auto max-w-2xl px-6 py-10 text-gray-900">
      {/* Business header image */}
      <PublicHeader className="max-w-2xl" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-wide text-gray-500">
            Invoice
          </p>

          <h1 className="mt-1 text-3xl font-semibold">
            {inv.number}
          </h1>
        </div>

        <span
          className={`rounded-full border px-3 py-1 text-xs font-medium ${BADGE[status]}`}
        >
          {status === "DUE"
            ? "Due"
            : status[0] + status.slice(1).toLowerCase()}
        </span>
      </div>

      <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-gray-500">From</p>

          <p className="font-medium">{business}</p>

          {emails.map((e) => (
            <p key={e}>
              <a
                href={`mailto:${e}`}
                className="underline"
              >
                {e}
              </a>
            </p>
          ))}
        </div>

        <div>
          <p className="text-gray-500">Billed to</p>

          <p className="font-medium">
            {inv.client.name}
          </p>

          <p>{inv.client.email}</p>
        </div>

        <div>
          <p className="text-gray-500">Issued</p>

          <p>
            {dateLong(inv.sentAt ?? inv.createdAt)}
          </p>
        </div>

        <div>
          <p className="text-gray-500">Due</p>

          <p>
            {inv.dueDate
              ? dateLong(inv.dueDate)
              : "On receipt"}
          </p>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 border-b pb-2 text-lg font-semibold">
          {inv.proposal.title}
        </h2>

        <table className="w-full text-sm">
          <tbody>
            <tr className="border-b">
              <td className="py-3">Project total</td>

              <td className="py-3 text-right">
                {money(inv.proposal.totalMinor)}
              </td>
            </tr>

            <tr className="border-b">
              <td className="py-3">
                Deposit already paid (
                {inv.proposal.depositPercent}%)
              </td>

              <td className="py-3 text-right">
                −{money(depositPart)}
              </td>
            </tr>

            <tr>
              <td className="pt-4 font-semibold">
                Balance due
              </td>

              <td className="pt-4 text-right text-xl font-semibold">
                {money(inv.amountMinor)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {status === "PAID" && (
        <div className="mt-8 rounded-lg border border-green-200 bg-green-50 p-5">
          <span className="inline-block rounded-full bg-green-700 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white">
            Paid in full
          </span>

          <p className="mt-3 font-medium text-green-900">
            Thank you!
          </p>

          <p className="mt-1 text-sm text-gray-700">
            {inv.paidAt
              ? `Received on ${dateLong(inv.paidAt)}. `
              : ""}

            {paid &&
            paid.chargeCurrency === "NGN" &&
            paid.currency !== "NGN"
              ? `Charged as ${formatMoney(
                  paid.ngnAmountMinor,
                  "NGN",
                )} through ${providerName(paid.provider)}.`
              : ""}
          </p>

          {supportUntil && (
            <p className="mt-3 text-sm text-gray-700">
              Your {SUPPORT_DAYS} days of free email support run until{" "}
              {dateLong(supportUntil)}. Email {emails.join(" or ")} any time.
            </p>
          )}
        </div>
      )}

      {status === "VOID" && (
        <div className="mt-8 rounded-lg border bg-gray-50 p-5 text-sm text-gray-700">
          This invoice has been cancelled. Please contact{" "}
          {business} at {emails.join(" or ")} if you have any questions.
        </div>
      )}

      {payable && (
        <div className="mt-8 rounded-lg border p-5">
          {status === "OVERDUE" && (
            <p className="mb-3 text-sm font-medium text-red-700">
              This invoice is past its due date. You can still pay it below.
            </p>
          )}

          {error && (
            <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
              We couldn&apos;t start the payment just now. Please try again in a
              moment, or contact {emails.join(" or ")}.
            </p>
          )}

          {process.env.NODE_ENV !== "production" &&
            error &&
            error !== "1" && (
              <p className="mb-3 break-words rounded-md bg-yellow-50 p-3 text-xs text-gray-700">
                Debug (local only): {error}
              </p>
            )}

          {reported && (
            <p className="mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
              You told us you paid by {reported.channel}.{" "}
              {business} will confirm once it arrives.
            </p>
          )}

          <PaymentMethodPicker
            token={token}
            target="invoice"
            payAction={`/i/${token}/pay`}
            amountText={money(inv.amountMinor)}
            reference={inv.number}
            providerLabel={provider}
            cardNote={cardNote}
            bankInstructions={bankInstructions}
            wallets={wallets}
            contactEmails={emails}
          />
        </div>
      )}

      {inv.currency !== "NGN" && naira && (
        <p className="mt-4 text-xs text-gray-400">
          Exchange rates by{" "}
          <a
            href="https://www.exchangerate-api.com"
            className="underline"
          >
            Exchange Rate API
          </a>
          .
        </p>
      )}
    </main>
  );
}
