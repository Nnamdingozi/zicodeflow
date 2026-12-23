// "use client";

// import { useActionState } from "react";
// import { savePaymentSettings } from "@/server/actions/payment-settings";

// export function PaymentSettingsForm({
//   bankInstructions,
//   cryptoWallets,
// }: {
//   bankInstructions: string;
//   cryptoWallets: string;
// }) {
//   const [state, action, pending] = useActionState(savePaymentSettings, {});

//   return (
//     <form action={action} className="mt-6 flex flex-col gap-6">
//       <label className="flex flex-col gap-1 text-sm">
//         <span className="font-medium">Bank transfer instructions</span>
//         <span className="text-xs text-gray-500">
//           Shown to clients as an alternative to paying by card. Include the account name, number,
//           bank, and any SWIFT or routing details.
//         </span>
//         <textarea
//           name="bankInstructions"
//           rows={6}
//           defaultValue={bankInstructions}
//           className="rounded-md border p-2"
//         />
//       </label>

//       <label className="flex flex-col gap-1 text-sm">
//         <span className="font-medium">Stablecoin wallets (USD proposals only)</span>
//         <span className="text-xs text-gray-500">
//           One per line, in the format <code>CURRENCY | Network | address</code>. Supported: USDC or
//           USDT on Polygon or Solana, USDC on Base, USDC, USDT or RLUSD on Ethereum. Get the address
//           from your Flutterwave dashboard, and double-check it: crypto payments cannot be reversed.
//         </span>
//         <textarea
//           name="cryptoWallets"
//           rows={5}
//           defaultValue={cryptoWallets}
//           placeholder={"USDC | Polygon | 0x...\nUSDT | Polygon | 0x..."}
//           className="rounded-md border p-2 font-mono text-xs"
//         />
//       </label>

//       <div className="flex items-center gap-3">
//         <button
//           disabled={pending}
//           className="rounded-md bg-black px-5 py-2 text-sm text-white disabled:opacity-50"
//         >
//           {pending ? "Saving..." : "Save"}
//         </button>
//         {state.message && (
//           <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p>
//         )}
//       </div>
//     </form>
//   );
// }

"use client";

import { useActionState } from "react";
import { savePaymentSettings } from "@/server/actions/payment-settings";

const BANK_ACCOUNTS = [
  {
    currency: "USD",
    title: "USD — US Dollar",
    description: "ACH, Wire and other supported USD transfers.",
    placeholder: [
      "Beneficiary name:",
      "Bank name:",
      "Account number:",
      "Account type:",
      "ACH routing number:",
      "Wire routing number:",
      "SWIFT code:",
      "Bank address:",
    ].join("\n"),
  },
  {
    currency: "GBP",
    title: "GBP — British Pound",
    description: "Supported UK bank transfers.",
    placeholder: [
      "Beneficiary name:",
      "Bank name:",
      "Account number:",
      "Sort code:",
      "IBAN (if provided):",
      "SWIFT code (if provided):",
    ].join("\n"),
  },
  {
    currency: "EUR",
    title: "EUR — Euro",
    description: "SEPA and other supported EUR transfers.",
    placeholder: [
      "Beneficiary name:",
      "Bank name:",
      "IBAN:",
      "BIC/SWIFT code:",
      "Bank address:",
    ].join("\n"),
  },
  {
    currency: "AED",
    title: "AED — UAE Dirham",
    description: "Supported AED bank transfers.",
    placeholder: [
      "Beneficiary name:",
      "Bank name:",
      "Account number:",
      "IBAN:",
      "SWIFT code:",
      "Bank address:",
    ].join("\n"),
  },
  {
    currency: "NGN",
    title: "NGN — Nigerian Naira",
    description: "Local Nigerian bank transfers.",
    placeholder: [
      "Account name:",
      "Bank name:",
      "Account number:",
    ].join("\n"),
  },
];

export function PaymentSettingsForm({
  bankAccounts,
  cryptoWallets,
}: {
  bankAccounts: Record<string, string>;
  cryptoWallets: string;
}) {
  const [state, action, pending] = useActionState(
    savePaymentSettings,
    {},
  );

  return (
    <form action={action} className="mt-6 flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">
          Bank receiving accounts
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Configure your receiving accounts once.
          Clients will see the account matching their
          invoice or proposal currency.
          Leave unused currencies empty.
        </p>
      </div>

      {BANK_ACCOUNTS.map((account) => (
        <label
          key={account.currency}
          className="flex flex-col gap-2 rounded-lg border p-4 text-sm"
        >
          <span className="font-semibold">
            {account.title}
          </span>

          <span className="text-xs text-gray-500">
            {account.description}
          </span>

          <textarea
            name={`bank_${account.currency}`}
            rows={8}
            maxLength={3000}
            defaultValue={
              bankAccounts[account.currency] ?? ""
            }
            placeholder={account.placeholder}
            className="rounded-md border p-3 text-sm"
          />
        </label>
      ))}

      <label className="flex flex-col gap-2 rounded-lg border p-4 text-sm">
        <span className="font-semibold">
          Stablecoin wallets
        </span>

        <span className="text-xs text-gray-500">
          For USD proposals and invoices only.
          Enter one wallet per line using the format
          CURRENCY | Network | Address.
          Only use receiving networks supported by
          your payment provider.
        </span>

        <textarea
          name="cryptoWallets"
          rows={6}
          maxLength={2000}
          defaultValue={cryptoWallets}
          placeholder={
            "USDC | Polygon | 0x...\n" +
            "USDT | Polygon | 0x..."
          }
          className="rounded-md border p-3 font-mono text-xs"
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          disabled={pending}
          className="rounded-md bg-black px-5 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending
            ? "Saving..."
            : "Save payment settings"}
        </button>

        {state.message && (
          <p
            className={`text-sm ${
              state.ok
                ? "text-green-700"
                : "text-red-600"
            }`}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}