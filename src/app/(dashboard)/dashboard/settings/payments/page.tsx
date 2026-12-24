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
import { PaymentSettingsOverview } from "@/components/payment-settings-overview";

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

  const bankAccounts: Record<string, string> = {};

  if (
    u?.bankAccounts &&
    typeof u.bankAccounts === "object" &&
    !Array.isArray(u.bankAccounts)
  ) {
    for (const [currency, value] of Object.entries(u.bankAccounts)) {
      if (typeof value === "string") {
        bankAccounts[currency] = value;
      }
    }
  }

  const cryptoWallets = u?.cryptoWallets ?? "";

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Link
          href="/dashboard"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Back to dashboard
        </Link>

        <header className="mt-5">
          <p className="text-sm font-medium text-primary">
            Workspace settings
          </p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Payment settings
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Configure your preferred receiving accounts and alternative
            payment methods. Your clients will automatically see the
            payment options available for their proposal or invoice currency.
          </p>
        </header>
      </div>

      <PaymentSettingsOverview
        bankAccounts={bankAccounts}
        cryptoWallets={cryptoWallets}
      />

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <h2 className="font-semibold">How payments work</h2>

        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            Online payments are processed securely through the configured
            payment provider.
          </li>

          <li>
            Bank transfer instructions are displayed only when a matching
            currency account is configured.
          </li>

          <li>
            Stablecoin wallets are available for USD proposals and invoices
            only.
          </li>

          <li>
            If no alternative payment method is configured, clients can
            still use online checkout.
          </li>

          <li>
            Manual payments must be verified before selecting
            <strong> Mark as received </strong>
            in your dashboard.
          </li>
        </ul>
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-semibold">Manage payment details</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Add, update or remove your receiving account information and
            stablecoin wallets below.
          </p>
        </div>

        <PaymentSettingsForm
          bankAccounts={bankAccounts}
          cryptoWallets={cryptoWallets}
        />
      </section>
    </main>
  );
}
