"use client";

import { useActionState } from "react";
import { savePaymentSettings } from "@/server/actions/payment-settings";

export function PaymentSettingsForm({
  bankInstructions,
  cryptoWallets,
}: {
  bankInstructions: string;
  cryptoWallets: string;
}) {
  const [state, action, pending] = useActionState(savePaymentSettings, {});

  return (
    <form action={action} className="mt-6 flex flex-col gap-6">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Bank transfer instructions</span>
        <span className="text-xs text-gray-500">
          Shown to clients as an alternative to paying by card. Include the account name, number,
          bank, and any SWIFT or routing details.
        </span>
        <textarea
          name="bankInstructions"
          rows={6}
          defaultValue={bankInstructions}
          className="rounded-md border p-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Stablecoin wallets (USD proposals only)</span>
        <span className="text-xs text-gray-500">
          One per line, in the format <code>CURRENCY | Network | address</code>. Supported: USDC or
          USDT on Polygon or Solana, USDC on Base, USDC, USDT or RLUSD on Ethereum. Get the address
          from your Flutterwave dashboard, and double-check it: crypto payments cannot be reversed.
        </span>
        <textarea
          name="cryptoWallets"
          rows={5}
          defaultValue={cryptoWallets}
          placeholder={"USDC | Polygon | 0x...\nUSDT | Polygon | 0x..."}
          className="rounded-md border p-2 font-mono text-xs"
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          disabled={pending}
          className="rounded-md bg-black px-5 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending ? "Saving..." : "Save"}
        </button>
        {state.message && (
          <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p>
        )}
      </div>
    </form>
  );
}