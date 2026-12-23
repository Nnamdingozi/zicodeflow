// /** Which provider charges a payment in a given client currency. Safe to import anywhere on the server. */
// // Flutterwave handles all of these. Paystack is only a fallback for any other currency.
// export const FLUTTERWAVE_CURRENCIES = ["NGN", "USD", "GBP", "EUR", "AED"] as const;

// export type Provider = "paystack" | "flutterwave";

// export function providerFor(currency: string): Provider {
//   if (!process.env.FLUTTERWAVE_SECRET_KEY) return "paystack";
//   return (FLUTTERWAVE_CURRENCIES as readonly string[]).includes(currency) ? "flutterwave" : "paystack";
// }

// /** True when the client's payment is converted to naira (Paystack) instead of charged in their own currency. */
// export function chargedInNaira(currency: string) {
//   return providerFor(currency) === "paystack";
// }

// export function providerName(p: string) {
//   if (p === "flutterwave") return "Flutterwave";
//   if (p === "manual") return "Manual";
//   return "Paystack";
// }


/**
 * Determines which online payment provider handles
 * a payment in the client's currency.
 *
 * Independent of manual bank account and stablecoin
 * payment settings.
 */

export const FLUTTERWAVE_CURRENCIES = [
  "NGN",
  "USD",
  "GBP",
  "EUR",
  "AED",
] as const;

export type Provider = "paystack" | "flutterwave";

/**
 * Select the configured online payment provider.
 *
 * Paystack is the fallback when Flutterwave is not
 * configured or the currency is outside its routing list.
 */
export function providerFor(currency: string): Provider {
  const normalizedCurrency = currency.trim().toUpperCase();

  if (!process.env.FLUTTERWAVE_SECRET_KEY?.trim()) {
    return "paystack";
  }

  return (
    FLUTTERWAVE_CURRENCIES as readonly string[]
  ).includes(normalizedCurrency)
    ? "flutterwave"
    : "paystack";
}

/**
 * True when the payment is processed in NGN
 * through Paystack.
 */
export function chargedInNaira(currency: string): boolean {
  return providerFor(currency) === "paystack";
}

/** Human-readable payment provider name. */
export function providerName(p: string): string {
  if (p === "flutterwave") return "Flutterwave";
  if (p === "manual") return "Manual";
  return "Paystack";
}