import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkoutRedirect } from "@/server/services/checkout-redirect";

export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;

  const p = await db.proposal.findUnique({ where: { token }, select: { id: true, status: true } });
  if (!p) return NextResponse.redirect(new URL("/", req.url), 303);
  if (p.status !== "ACCEPTED") {
    return NextResponse.redirect(new URL(`/p/${token}`, req.url), 303);
  }

  return checkoutRedirect(req, token, p.id);
}