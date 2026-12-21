"use client";

import { useActionState } from "react";
import { previewReminders } from "@/server/actions/reminders";

export function RemindersPreview() {
  const [state, action, pending] = useActionState(previewReminders, {});

  return (
    <form action={action} className="mt-3 flex flex-col gap-2">
      <div>
        <button
          disabled={pending}
          className="rounded-md border px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          {pending ? "Checking..." : "Preview reminders due"}
        </button>
      </div>
      {state.message && <p className="text-sm text-gray-600">{state.message}</p>}
      {state.lines && state.lines.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
          {state.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </form>
  );
}