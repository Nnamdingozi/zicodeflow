"use client";

import { useActionState } from "react";
import type { SendState } from "@/server/actions/send-client";

export function SendEmailButton({
  action,
  idName,
  idValue,
  label,
  hint,
}: {
  action: (prev: SendState, formData: FormData) => Promise<SendState>;
  idName: string;
  idValue: string;
  label: string;
  hint?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name={idName} value={idValue} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={pending}
          className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending ? "Sending..." : label}
        </button>
        {hint && <span className="text-xs text-gray-500">{hint}</span>}
      </div>
      {state.message && (
        <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p>
      )}
    </form>
  );
}