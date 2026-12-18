import "server-only";
import { fromMinor } from "@/lib/money";

export type FxQuote = { rate: number; source: string; at: Date };

/** Rate for converting 1 unit of `currency` into NGN. */
export async function getRateToNgn(currency: string): Promise<FxQuote> {
  if (currency === "NGN") return { rate: 1, source: "native", at: new Date() };

  const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(currency)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Exchange rate request failed (${res.status})`);

  const json = await res.json();
  const base = json?.rates?.NGN;
  if (json?.result !== "success" || typeof base !== "number" || !Number.isFinite(base) || base <= 0) {
    throw new Error("Exchange rate response was not usable");
  }

  // Optional safety margin for rate movement, for example FX_MARKUP_PERCENT="2". Default 0.
  const markup = Number(process.env.FX_MARKUP_PERCENT ?? "0");
  const safeMarkup = Number.isFinite(markup) && markup >= 0 && markup <= 20 ? markup : 0;

  const at =
    typeof json.time_last_update_unix === "number"
      ? new Date(json.time_last_update_unix * 1000)
      : new Date();

  return { rate: base * (1 + safeMarkup / 100), source: "exchangerate-api (open)", at };
}

/** Converts an amount in minor units of `currency` to kobo, rounded to whole naira. */
export function convertToNgnMinor(amountMinor: number, currency: string, rate: number) {
  const naira = Math.round(fromMinor(amountMinor, currency) * rate);
  return naira * 100;
}