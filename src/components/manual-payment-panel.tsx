"use client";

import { useActionState } from "react";
import { markPaymentReceived } from "@/server/actions/manual-payments";
import { MANUAL_METHODS } from "@/lib/crypto-wallets";

export function ManualPaymentPanel({
  proposalId,
  invoiceId,
  label,
  reportedMethod,
  reportedNote,
}: {
  proposalId: string;
  invoiceId: string | null;
  label: string;
  reportedMethod?: string | null;
  reportedNote?: string | null;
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
      className={`rounded-md border p-3 text-sm ${reportedMethod ? "border-amber-300 bg-amber-50" : "bg-white"}`}
    >
      <input type="hidden" name="proposalId" value={proposalId} />
      {invoiceId && <input type="hidden" name="invoiceId" value={invoiceId} />}
      <p className="font-medium">{label}</p>
      {reportedMethod && (
        <p className="mt-1 text-xs text-amber-900">
          The client reported paying by {reportedMethod}
          {reportedNote ? ` (reference: ${reportedNote})` : ""}. Check that it arrived before
          confirming.
        </p>
      )}
      <p className="mt-2 text-xs text-gray-500">
        This only records how the money arrived. Clients choose their own payment method.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          <span className="text-xs text-gray-600">How did it arrive?</span>
          <select
            name="method"
            defaultValue={reportedMethod ?? "Bank transfer"}
            className="rounded-md border p-2"
          >
            {MANUAL_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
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