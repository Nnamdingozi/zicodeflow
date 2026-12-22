/** Which provider charges a payment in a given client currency. Safe to import anywhere on the server. */
// Confirm these against the currencies your Flutterwave account can collect.
export const FLUTTERWAVE_CURRENCIES = ["USD", "GBP", "EUR", "CAD", "GHS", "KES", "ZAR"] as const;

export type Provider = "paystack" | "flutterwave";

export function providerFor(currency: string): Provider {
  if (currency === "NGN") return "paystack";
  if (!process.env.FLUTTERWAVE_SECRET_KEY) return "paystack";
  return (FLUTTERWAVE_CURRENCIES as readonly string[]).includes(currency) ? "flutterwave" : "paystack";
}

/** True when the client's payment is converted to naira (Paystack) instead of charged in their own currency. */
export function chargedInNaira(currency: string) {
  return providerFor(currency) === "paystack";
}

export function providerName(p: string) {
  return p === "flutterwave" ? "Flutterwave" : "Paystack";
}