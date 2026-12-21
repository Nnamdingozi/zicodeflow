"use server";

import { requireUser } from "@/lib/session";
import { sendOnboardingInvite } from "@/server/services/send-invite";
import type { SendState } from "@/server/actions/send-client";

export async function emailOnboardingInvite(
  _prev: SendState,
  formData: FormData,
): Promise<SendState> {
  const user = await requireUser();
  const res = await sendOnboardingInvite(
    user.id,
    String(formData.get("name") ?? ""),
    String(formData.get("email") ?? ""),
  );
  return res.ok ? { ok: true, message: `Sent to ${res.to}.` } : { ok: false, message: res.error };
}