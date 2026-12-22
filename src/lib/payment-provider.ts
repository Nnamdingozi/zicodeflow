/** Which provider charges a payment in a given client currency. Safe to import anywhere on the server. */
// Flutterwave handles all of these. Paystack is only a fallback for any other currency.
export const FLUTTERWAVE_CURRENCIES = ["NGN", "USD", "GBP", "EUR", "AED"] as const;

export type Provider = "paystack" | "flutterwave";

export function providerFor(currency: string): Provider {
  if (!process.env.FLUTTERWAVE_SECRET_KEY) return "paystack";
  return (FLUTTERWAVE_CURRENCIES as readonly string[]).includes(currency) ? "flutterwave" : "paystack";
}

/** True when the client's payment is converted to naira (Paystack) instead of charged in their own currency. */
export function chargedInNaira(currency: string) {
  return providerFor(currency) === "paystack";
}

export function providerName(p: string) {
  if (p === "flutterwave") return "Flutterwave";
  if (p === "manual") return "Manual";
  return "Paystack";
}