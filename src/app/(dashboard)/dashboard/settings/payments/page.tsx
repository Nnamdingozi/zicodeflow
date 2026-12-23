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
      bankInstructions: true,
      cryptoWallets: true,
    },
  });

  const bankAccounts: Record<string, string> = {};

  const savedAccounts = u?.bankAccounts;

  if (
    savedAccounts &&
    typeof savedAccounts === "object" &&
    !Array.isArray(savedAccounts)
  ) {
    for (const [currency, instructions] of Object.entries(
      savedAccounts,
    )) {
      if (typeof instructions === "string") {
        bankAccounts[currency] = instructions;
      }
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <Link
        href="/dashboard"
        className="text-sm text-gray-500 hover:underline"
      >
        Back to dashboard
      </Link>

      <h1 className="mt-3 text-2xl font-semibold">
        Payment settings
      </h1>

      <p className="mt-2 text-sm text-gray-600">
        Online payments are processed through your
        configured payment provider. Bank transfers
        and stablecoin payments are confirmed manually
        once the funds have arrived.
      </p>

      {u?.bankInstructions && (
        <details className="mt-4 rounded-md border p-3 text-sm">
          <summary className="cursor-pointer font-medium">
            Previously saved bank instructions
          </summary>

          <p className="mt-2 text-xs text-gray-500">
            Copy these details into the appropriate
            currency sections below.
          </p>

          <p className="mt-2 whitespace-pre-wrap">
            {u.bankInstructions}
          </p>
        </details>
      )}

      <PaymentSettingsForm
        bankAccounts={bankAccounts}
        cryptoWallets={u?.cryptoWallets ?? ""}
      />
    </main>
  );
}