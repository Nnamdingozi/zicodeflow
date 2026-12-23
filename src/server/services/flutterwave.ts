// import "server-only";

// const BASE = "https://api.flutterwave.com/v3";

// function secretKey() {
//   const k = process.env.FLUTTERWAVE_SECRET_KEY;
//   if (!k) throw new Error("FLUTTERWAVE_SECRET_KEY is not set");
//   return k;
// }

// /** Starts Flutterwave's hosted checkout. `amount` is in major units (for example 250.5 dollars). */
// export async function initializeFlutterwave(a: {
//   reference: string;
//   amount: number;
//   currency: string;
//   redirectUrl: string;
//   email: string;
//   name: string;
//   title: string;
//   description: string;
// }) {
//   const res = await fetch(`${BASE}/payments`, {
//     method: "POST",
//     headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/json" },
//     body: JSON.stringify({
//       tx_ref: a.reference,
//       amount: a.amount,
//       currency: a.currency,
//       redirect_url: a.redirectUrl,
//       customer: { email: a.email, name: a.name },
//       customizations: { title: a.title.slice(0, 60), description: a.description.slice(0, 120) },
//     }),
//     signal: AbortSignal.timeout(15000),
//   });
//   const json = await res.json().catch(() => null);
//   if (!res.ok || json?.status !== "success" || !json?.data?.link) {
//     throw new Error(`Flutterwave initialize failed: ${json?.message ?? res.status}`);
//   }
//   return { link: String(json.data.link) };
// }

// export type FlutterwaveVerified = {
//   status: string;
//   tx_ref: string;
//   amount: number;
//   currency: string;
//   payment_type?: string | null;
//   created_at?: string | null;
//   processor_response?: string | null;
// };

// /** Returns the transaction, or null when it does not exist yet (the customer has not paid). */
// export async function verifyFlutterwaveByRef(txRef: string): Promise<FlutterwaveVerified | null> {
//   const res = await fetch(
//     `${BASE}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`,
//     {
//       headers: { Authorization: `Bearer ${secretKey()}` },
//       cache: "no-store",
//       signal: AbortSignal.timeout(15000),
//     },
//   );
//   const json = await res.json().catch(() => null);
//   if (res.status === 401 || res.status >= 500) {
//     throw new Error(`Flutterwave verify failed: ${json?.message ?? res.status}`);
//   }
//   if (!res.ok || json?.status !== "success" || !json?.data) return null;
//   return json.data as FlutterwaveVerified;
// }

import "server-only";

const BASE = "https://api.flutterwave.com/v3";
function secretKey() {
  const k = process.env.FLUTTERWAVE_SECRET_KEY?.trim();
  if (!k) throw new Error("FLUTTERWAVE_SECRET_KEY is not set");
  return k;
}

/** Hosted checkout accepts major currency units. No FX conversion here. */
export async function initializeFlutterwave(a: {
  reference: string; amount: number; currency: string; redirectUrl: string;
  email: string; name: string; title: string; description: string;
}) {
  if (!Number.isFinite(a.amount) || a.amount <= 0) throw new Error("Invalid payment amount");
  const res = await fetch(`${BASE}/payments`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      tx_ref: a.reference,
      amount: a.amount,
      currency: a.currency.trim().toUpperCase(),
      redirect_url: a.redirectUrl,
      customer: { email: a.email, name: a.name },
      customizations: { title: a.title.slice(0, 60), description: a.description.slice(0, 120) },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.status !== "success" || typeof json?.data?.link !== "string" || !json.data.link) {
    throw new Error(`Flutterwave initialize failed: ${json?.message ?? res.status}`);
  }
  return { link: json.data.link as string };
}

export type FlutterwaveVerified = {
  status: string;
  tx_ref: string;
  amount: number;
  currency: string;
  payment_type?: string | null;
  created_at?: string | null;
  processor_response?: string | null;
};

export async function verifyFlutterwaveByRef(txRef: string): Promise<FlutterwaveVerified | null> {
  if (!txRef) throw new Error("Missing transaction reference");
  const res = await fetch(`${BASE}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`, {
    headers: { Authorization: `Bearer ${secretKey()}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => null);
  if (res.status === 401 || res.status === 403 || res.status === 429 || res.status >= 500) {
    throw new Error(`Flutterwave verify failed: ${json?.message ?? res.status}`);
  }
  if (!res.ok || json?.status !== "success" || !json?.data) return null;
  const v = json.data;
  if (v.tx_ref !== txRef) throw new Error("Flutterwave transaction reference mismatch");
  if (v.status !== "successful") return null;
  const amount = Number(v.amount);
  if (!Number.isFinite(amount) || amount <= 0 ||
      typeof v.currency !== "string" || !/^[A-Za-z]{3}$/.test(v.currency.trim())) {
    throw new Error("Invalid verified Flutterwave amount or currency");
  }
  return { ...v, amount, currency: v.currency.trim().toUpperCase() } as FlutterwaveVerified;
}
