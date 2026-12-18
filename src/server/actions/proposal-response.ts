"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/lib/db";
import { DECLINE_CATEGORIES } from "@/lib/proposal/decline";
import { notifyOwnerProposalEvent } from "@/server/services/notifications";

function isOpen(status: string, validUntil: Date | null) {
  const expired = validUntil !== null && validUntil < new Date();
  return (status === "SENT" || status === "VIEWED") && !expired;
}

const ownerSelect = {
  email: true,
  businessName: true,
  telegramChatId: true,
  notifyEmail: true,
  notifyTelegram: true,
} as const;

export async function submitDecline(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const category = String(formData.get("category") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 2000);

  if (!(DECLINE_CATEGORIES as readonly string[]).includes(category)) {
    redirect(`/p/${token}/decline`);
  }

  const p = await db.proposal.findUnique({
    where: { token },
    include: { client: true, user: { select: ownerSelect } },
  });
  if (!p) redirect("/");
  if (p.status === "ACCEPTED") redirect(`/p/${token}/accepted`);

  // Already declined: just let the client update their reason.
  if (p.status === "DECLINED") {
    await db.declineReason.upsert({
      where: { proposalId: p.id },
      update: { category, reason },
      create: { proposalId: p.id, category, reason },
    });
    redirect(`/p/${token}/declined`);
  }

  if (!isOpen(p.status, p.validUntil)) redirect(`/p/${token}`);

  const res = await db.proposal.updateMany({
    where: { id: p.id, status: { in: ["SENT", "VIEWED"] } },
    data: { status: "DECLINED", declinedAt: new Date() },
  });

  if (res.count === 1) {
    await db.declineReason.upsert({
      where: { proposalId: p.id },
      update: { category, reason },
      create: { proposalId: p.id, category, reason },
    });

    after(async () => {
      try {
        await notifyOwnerProposalEvent({
          owner: p.user,
          event: "declined",
          proposalTitle: p.title,
          clientName: p.client.name,
          clientEmail: p.client.email,
          detail: reason ? `${category}: ${reason}` : category,
        });
      } catch (e) {
        console.error("Decline notification failed", e);
      }
    });
  }

  redirect(`/p/${token}/declined`);
}