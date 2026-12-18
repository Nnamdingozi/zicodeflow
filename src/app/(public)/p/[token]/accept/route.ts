import { NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { notifyOwnerProposalEvent } from "@/server/services/notifications";
import { checkoutRedirect } from "@/server/services/checkout-redirect";

export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const go = (path: string) => NextResponse.redirect(new URL(path, req.url), 303);

  const p = await db.proposal.findUnique({
    where: { token },
    include: {
      client: true,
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
  if (!p) return go("/");
  if (p.status === "ACCEPTED") return go(`/p/${token}/accepted`);

  const expired = p.validUntil !== null && p.validUntil < new Date();
  const open = (p.status === "SENT" || p.status === "VIEWED") && !expired;
  if (!open || p.totalMinor <= 0) return go(`/p/${token}`);

  // Only the first request changes the status, so double clicks cannot notify twice.
  const res = await db.proposal.updateMany({
    where: { id: p.id, status: { in: ["SENT", "VIEWED"] } },
    data: { status: "ACCEPTED", acceptedAt: new Date() },
  });
  if (res.count !== 1) return go(`/p/${token}/accepted`);

  after(async () => {
    try {
      await notifyOwnerProposalEvent({
        owner: p.user,
        event: "accepted",
        proposalTitle: p.title,
        clientName: p.client.name,
        clientEmail: p.client.email,
      });
    } catch (e) {
      console.error("Accept notification failed", e);
    }
  });

  return checkoutRedirect(req, token, p.id);
}