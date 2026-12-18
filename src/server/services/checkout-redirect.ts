import "server-only";
import { NextResponse } from "next/server";
import { createDepositCheckout, createInvoiceCheckout } from "@/server/services/payments";

async function run(
  req: Request,
  pagePath: string,
  start: () => Promise<string | null>,
) {
  let url: string | null = null;
  let failure: string | null = null;
  try {
    url = await start();
  } catch (e) {
    console.error("Checkout failed:", e);
    failure = e instanceof Error ? e.message : "Unknown error";
  }

  if (failure !== null) {
    // The reason is only shown while developing locally.
    const code =
      process.env.NODE_ENV === "production" ? "1" : encodeURIComponent(failure.slice(0, 300));
    return NextResponse.redirect(new URL(`${pagePath}?error=${code}`, req.url), 303);
  }

  return NextResponse.redirect(url ?? new URL(pagePath, req.url), 303);
}

/** Deposit: real HTTP redirect to Paystack, or back to the accepted page. */
export function checkoutRedirect(req: Request, token: string, proposalId: string) {
  return run(req, `/p/${token}/accepted`, () => createDepositCheckout(proposalId));
}

/** Invoice: real HTTP redirect to Paystack, or back to the invoice page. */
export function invoiceCheckoutRedirect(req: Request, token: string, invoiceId: string) {
  return run(req, `/i/${token}`, () => createInvoiceCheckout(invoiceId));
}