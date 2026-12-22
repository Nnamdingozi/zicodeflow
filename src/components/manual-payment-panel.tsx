"use client";

import { useActionState } from "react";
import { markPaymentReceived } from "@/server/actions/manual-payments";
import { MANUAL_METHODS } from "@/lib/crypto-wallets";

export function ManualPaymentPanel({
  proposalId,
  invoiceId,
  label,
}: {
  proposalId: string;
  invoiceId: string | null;
  label: string;
}) {
  const [state, action, pending] = useActionState(markPaymentReceived, {});

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Mark this payment as received? Do this only after the money has arrived.")) {
          e.preventDefault();
        }
      }}
      className="rounded-md border bg-white p-3 text-sm"
    >
      <input type="hidden" name="proposalId" value={proposalId} />
      {invoiceId && <input type="hidden" name="invoiceId" value={invoiceId} />}
      <p className="font-medium">{label}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select name="method" defaultValue="Bank transfer" className="rounded-md border p-2">
          {MANUAL_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <button disabled={pending} className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-50">
          {pending ? "Saving..." : "Mark as received"}
        </button>
      </div>
      {state.message && (
        <p className={`mt-2 ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p>
      )}
    </form>
  );
}