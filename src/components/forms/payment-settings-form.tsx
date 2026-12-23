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

import { useState, useTransition } from "react";

import {
  saveBankAccount,
  saveStablecoinWallets,
  type PaymentSettingsState,
} from "@/server/actions/payment-settings";

import { parseWallets } from "@/lib/crypto-wallets";

const BANK_ACCOUNTS = [
  {
    currency: "USD",
    title: "USD — US Dollar",
    description: "ACH, Wire and supported USD transfers.",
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
      "Bank address:",
    ].join("\n"),
  },
  {
    currency: "EUR",
    title: "EUR — Euro",
    description: "SEPA and supported EUR transfers.",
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
] as const;

type EditorProps = {
  title: string;
  description: string;
  initialValue: string;
  placeholder: string;
  buttonLabel: string;
  maxLength: number;
  rows?: number;
  monospace?: boolean;
  onSave: (
    value: string,
  ) => Promise<PaymentSettingsState>;
};

/**
 * Independent editor.
 * Each instance owns its data and save state.
 */
function SettingsEditor({
  title,
  description,
  initialValue,
  placeholder,
  buttonLabel,
  maxLength,
  rows = 10,
  monospace = false,
  onSave,
}: EditorProps) {
  const [value, setValue] = useState(initialValue);

  const [savedValue, setSavedValue] =
    useState(initialValue);

  const [result, setResult] =
    useState<PaymentSettingsState | null>(null);

  const [pending, startTransition] = useTransition();

  const dirty = value !== savedValue;

  function handleSave() {
    if (pending || !dirty) return;

    setResult(null);

    startTransition(async () => {
      try {
        const response = await onSave(value);

        setResult(response);

        if (response.ok) {
          setValue(response.value);
          setSavedValue(response.value);
        }
      } catch {
        setResult({
          ok: false,
          message:
            "Unable to confirm the save. Your entered information is still here. Check your connection and try again.",
        });
      }
    });
  }

  const status = pending
    ? "Saving..."
    : result?.ok === false
      ? "Needs attention"
      : dirty
        ? "Unsaved changes"
        : savedValue.trim()
          ? "Saved"
          : "Not configured";

  const statusClass = pending
    ? "bg-blue-50 text-blue-700"
    : result?.ok === false
      ? "bg-red-50 text-red-700"
      : dirty
        ? "bg-amber-50 text-amber-800"
        : savedValue.trim()
          ? "bg-green-50 text-green-700"
          : "bg-gray-100 text-gray-600";

  return (
    <section className="w-full rounded-lg border p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">
          {title}
        </h3>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass}`}
        >
          {status}
        </span>
      </div>

      <p className="mt-2 text-sm text-gray-500">
        {description}
      </p>

      <textarea
        aria-label={title}
        rows={rows}
        maxLength={maxLength}
        wrap="soft"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setResult(null);
        }}
        placeholder={placeholder}
        disabled={pending}
        className={`mt-4 w-full resize-y rounded-md border p-4 text-sm leading-relaxed disabled:opacity-60 ${
          monospace ? "font-mono" : ""
        }`}
      />

      <div className="mt-1 text-right text-xs text-gray-400">
        {value.length}/{maxLength}
      </div>

      {result && (
        <div
          role={result.ok ? "status" : "alert"}
          className={`mt-3 whitespace-pre-line rounded-md p-3 text-sm ${
            result.ok
              ? "bg-green-50 text-green-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {result.message}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={pending || !dirty}
          className="rounded-md bg-black px-5 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "Saving..." : buttonLabel}
        </button>

        {dirty && !pending && (
          <button
            type="button"
            onClick={() => {
              setValue(savedValue);
              setResult(null);
            }}
            className="rounded-md border px-4 py-2.5 text-sm"
          >
            Discard changes
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Validate wallets in the browser before calling
 * the server. Accept ETH as shorthand for Ethereum.
 */
async function validateAndSaveWallets(
  text: string,
): Promise<PaymentSettingsState> {
  const normalizedInput = text
    .split(/\r?\n/)
    .map((line) => {
      const parts = line.split("|");

      if (
        parts.length === 3 &&
        parts[1].trim().toLowerCase() === "eth"
      ) {
        parts[1] = " Ethereum ";
      }

      return parts.join("|");
    })
    .join("\n");

  const { wallets, errors } =
    parseWallets(normalizedInput);

  if (errors.length > 0) {
    return {
      ok: false,
      message: errors.join("\n"),
    };
  }

  const normalized = wallets
    .map(
      (w) =>
        `${w.currency} | ${w.network} | ${w.address}`,
    )
    .join("\n");

  return saveStablecoinWallets(normalized);
}

export function PaymentSettingsForm({
  bankAccounts,
  cryptoWallets,
}: {
  bankAccounts: Record<string, string>;
  cryptoWallets: string;
}) {
  return (
    <div className="mt-6 flex w-full flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold">
          Bank receiving accounts
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Configure and save each receiving account
          independently. Your clients will see only the
          account matching their proposal or invoice
          currency.
        </p>

        <p className="mt-1 text-sm text-gray-500">
          To remove an account, clear its details and
          click its Save button.
        </p>
      </div>

      {BANK_ACCOUNTS.map((account) => (
        <SettingsEditor
          key={account.currency}
          title={account.title}
          description={account.description}
          initialValue={
            bankAccounts[account.currency] ?? ""
          }
          placeholder={account.placeholder}
          buttonLabel={`Save ${account.currency} account`}
          maxLength={3000}
          rows={10}
          onSave={(value) =>
            saveBankAccount(account.currency, value)
          }
        />
      ))}

      <div className="mt-4">
        <h2 className="text-xl font-semibold">
          Stablecoin payments
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Available for USD proposals and invoices only.
        </p>
      </div>

      <SettingsEditor
        title="Stablecoin wallets"
        description="Enter one wallet per line using CURRENCY | Network | Address. Supported networks: Solana, Ethereum (ETH), Base and Polygon."
        initialValue={cryptoWallets}
        placeholder={
          "USDC | Ethereum | 0x...\n" +
          "USDT | Polygon | 0x..."
        }
        buttonLabel="Save stablecoin wallets"
        maxLength={2000}
        rows={8}
        monospace
        onSave={validateAndSaveWallets}
      />
    </div>
  );
}