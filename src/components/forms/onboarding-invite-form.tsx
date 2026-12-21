"use client";

import { useActionState } from "react";
import { emailOnboardingInvite } from "@/server/actions/send-invite";

export function OnboardingInviteForm() {
  const [state, action, pending] = useActionState(emailOnboardingInvite, {});

  return (
    <form action={action} className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <input
          name="name"
          placeholder="Client name (optional)"
          className="w-48 rounded-md border p-2 text-sm"
        />
        <input
          name="email"
          type="email"
          required
          placeholder="Client email"
          className="w-64 rounded-md border p-2 text-sm"
        />
        <button
          disabled={pending}
          className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending ? "Sending..." : "Email form"}
        </button>
      </div>
      {state.message && (
        <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p>
      )}
    </form>
  );
}