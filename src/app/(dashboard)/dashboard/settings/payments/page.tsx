// import Link from "next/link";
// import { db } from "@/lib/db";
// import { requireUser } from "@/lib/session";
// import { PaymentSettingsForm } from "@/components/forms/payment-settings-form";

// export const instant = false;

// export default async function PaymentSettingsPage() {
//   const user = await requireUser();
//   const u = await db.user.findUnique({
//     where: { id: user.id },
//     select: { bankInstructions: true, cryptoWallets: true },
//   });

//   return (
//     <main className="mx-auto max-w-2xl p-6">
//       <Link href="/dashboard" className="text-sm text-gray-500 hover:underline">
//         Back to dashboard
//       </Link>
//       <h1 className="mt-3 text-2xl font-semibold">Payment settings</h1>
//       <p className="mt-2 text-sm text-gray-600">
//         Card payments go through Flutterwave automatically. These extra methods appear on your
//         clients&apos; payment pages. You confirm them yourself with <strong>Mark as received</strong>{" "}
//         on the proposal page once the money has arrived.
//       </p>
//       <PaymentSettingsForm
//         bankInstructions={u?.bankInstructions ?? ""}
//         cryptoWallets={u?.cryptoWallets ?? ""}
//       />
//     </main>
//   );
// }


import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { PaymentSettingsForm } from "@/components/forms/payment-settings-form";

export const instant = false;

export default async function PaymentSettingsPage() {
  const user = await requireUser();

  const u = await db.user.findUnique({
    where: { id: user.id },
    select: {
      bankAccounts: true,
      cryptoWallets: true,
    },
  });

  // Safely convert stored bank accounts into form values.
  const bankAccounts: Record<string, string> = {};

  if (
    u?.bankAccounts &&
    typeof u.bankAccounts === "object" &&
    !Array.isArray(u.bankAccounts)
  ) {
    for (const [currency, value] of Object.entries(
      u.bankAccounts,
    )) {
      if (typeof value === "string") {
        bankAccounts[currency] = value;
      }
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/dashboard"
        className="text-sm text-gray-500 hover:underline"
      >
        ← Back to dashboard
      </Link>

      <header className="mt-5">
        <h1 className="text-3xl font-semibold tracking-tight">
          Payment settings
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          Configure your preferred receiving accounts and
          alternative payment methods. Your clients will
          automatically see the payment options available
          for their proposal or invoice currency.
        </p>
      </header>

      <div className="mt-6 rounded-lg border bg-gray-50 p-5">
        <h2 className="font-semibold">
          How payments work
        </h2>

        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
          <li>
            Online payments are processed securely through
            the configured payment provider.
          </li>

          <li>
            Bank transfer instructions are displayed only
            when a matching currency account is configured.
          </li>

          <li>
            Stablecoin wallets are available for USD
            proposals and invoices only.
          </li>

          <li>
            If no alternative payment method is configured,
            clients can still use online checkout.
          </li>

          <li>
            Manual payments must be verified before selecting
            <strong> Mark as received </strong>
            in your dashboard.
          </li>
        </ul>
      </div>

      <section className="mt-8 w-full">
        <PaymentSettingsForm
          bankAccounts={bankAccounts}
          cryptoWallets={u?.cryptoWallets ?? ""}
        />
      </section>
    </main>
  );
}