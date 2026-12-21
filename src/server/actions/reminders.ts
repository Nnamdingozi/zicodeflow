"use server";

import { requireUser } from "@/lib/session";
import { runReminders } from "@/server/services/reminders";

export type PreviewState = { lines?: string[]; message?: string };

/** Lists what the next reminder run would send for this user. Sends nothing. */
export async function previewReminders(_prev: PreviewState, _formData: FormData): Promise<PreviewState> {
  const user = await requireUser();
  const r = await runReminders({ dryRun: true, userId: user.id });
  const lines = r.items.map((i) => `${i.label}: "${i.subject}" to ${i.to}`);
  const message = r.warning
    ? `Note: ${r.warning}`
    : lines.length === 0
      ? "Nothing is due right now."
      : undefined;
  return { lines, message };
}