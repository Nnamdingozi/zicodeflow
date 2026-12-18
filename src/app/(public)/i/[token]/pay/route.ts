import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { invoiceCheckoutRedirect } from "@/server/services/checkout-redirect";

export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;

  const inv = await db.invoice.findUnique({ where: { token }, select: { id: true, status: true } });
  if (!inv) return NextResponse.redirect(new URL("/", req.url), 303);
  if (inv.status !== "SENT" && inv.status !== "OVERDUE") {
    return NextResponse.redirect(new URL(`/i/${token}`, req.url), 303);
  }

  return invoiceCheckoutRedirect(req, token, inv.id);
}