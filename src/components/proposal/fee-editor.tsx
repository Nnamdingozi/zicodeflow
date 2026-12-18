"use client";

import { useState } from "react";
import { setMainFee } from "@/server/actions/proposals";
import { formatMoney, splitDeposit, toMinor } from "@/lib/money";

export function FeeEditor({
  proposalId,
  currency,
  depositPercent,
  initialAmount,
}: {
  proposalId: string;
  currency: string;
  depositPercent: number;
  initialAmount: number;
}) {
  const [value, setValue] = useState(initialAmount ? String(initialAmount) : "");
  const amount = Number(value.replace(/,/g, ""));
  const valid = value !== "" && Number.isFinite(amount) && amount >= 0;
  const total = valid ? toMinor(amount, currency) : 0;
  const { deposit, balance } = splitDeposit(total, depositPercent);

  return (
    <form action={setMainFee} className="flex flex-col gap-2 text-sm">
      <input type="hidden" name="proposalId" value={proposalId} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-medium">Website fee ({currency})</span>
          <input
            name="amount"
            type="number"
            min="0"
            step="0.01"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 1500"
            className="w-48 rounded-md border p-2"
          />
        </label>
        <button className="rounded-md bg-black px-4 py-2 text-white">Save fee</button>
      </div>
      {valid && total > 0 && (
        <p className="text-gray-700">
          Deposit ({depositPercent}%): <strong>{formatMoney(deposit, currency)}</strong> · Balance:{" "}
          <strong>{formatMoney(balance, currency)}</strong>
        </p>
      )}
      <p className="text-xs text-gray-500">The preview below updates when you press Save fee.</p>
    </form>
  );
}