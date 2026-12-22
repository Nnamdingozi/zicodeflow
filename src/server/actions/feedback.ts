"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { notifyFeedbackReceived } from "@/server/services/notifications";
import { sendFeedbackRequestNow } from "@/server/services/feedback";
import type { SendState } from "@/server/actions/send-client";

/** The client's feedback form. */
export async function submitFeedback(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 3000);
  const canPublish = formData.get("canPublish") === "on";

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) redirect(`/feedback/${token}`);

  const f = await db.feedback.findUnique({
    where: { token },
    include: {
      proposal: { include: { client: true } },
      user: {
        select: {
          email: true,
          businessName: true,
          telegramChatId: true,
          notifyEmail: true,
          notifyTelegram: true,
        },
      },
    },
  });
  if (!f) redirect("/");

  // Only the first submission counts, so a double click cannot notify twice.
  const res = await db.feedback.updateMany({
    where: { token, submittedAt: null },
    data: { rating, comment: comment || null, canPublish, submittedAt: new Date() },
  });

  if (res.count === 1) {
    after(async () => {
      try {
        await notifyFeedbackReceived({
          owner: f.user,
          clientName: f.proposal.client.name,
          proposalTitle: f.proposal.title,
          rating,
          comment,
          canPublish,
        });
      } catch (e) {
        console.error("Feedback notification failed", e);
      }
    });
  }

  redirect(`/feedback/${token}`);
}

/** The "send feedback request" button on your proposal page. */
export async function emailFeedbackRequest(_prev: SendState, formData: FormData): Promise<SendState> {
  const user = await requireUser();
  const id = String(formData.get("proposalId") ?? "");
  const res = await sendFeedbackRequestNow(user.id, id);
  revalidatePath(`/dashboard/proposals/${id}`);
  return res.ok ? { ok: true, message: `Emailed to ${res.to}.` } : { ok: false, message: res.error };
}