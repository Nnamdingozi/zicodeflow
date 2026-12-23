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

  if (!k) {
    throw new Error("FLUTTERWAVE_SECRET_KEY is not set");
  }

  return k;
}

/**
 * Starts Flutterwave hosted checkout.
 * Amount is expressed in major currency units.
 */
export async function initializeFlutterwave(a: {
  reference: string;
  amount: number;
  currency: string;
  redirectUrl: string;
  email: string;
  name: string;
  title: string;
  description: string;
}) {
  const currency = a.currency.trim().toUpperCase();

  if (!Number.isFinite(a.amount) || a.amount <= 0) {
    throw new Error("Invalid Flutterwave payment amount");
  }

  const res = await fetch(`${BASE}/payments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tx_ref: a.reference,
      amount: a.amount,
      currency,
      redirect_url: a.redirectUrl,
      customer: {
        email: a.email,
        name: a.name,
      },
      customizations: {
        title: a.title.slice(0, 60),
        description: a.description.slice(0, 120),
      },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  const json = await res.json().catch(() => null);

  if (
    !res.ok ||
    json?.status !== "success" ||
    !json?.data?.link
  ) {
    throw new Error(
      `Flutterwave initialize failed: ${
        json?.message ?? res.status
      }`,
    );
  }

  return {
    link: String(json.data.link),
  };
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

/**
 * Verifies a Flutterwave transaction using its reference.
 */
export async function verifyFlutterwaveByRef(
  txRef: string,
): Promise<FlutterwaveVerified | null> {
  const reference = txRef.trim();

  if (!reference) {
    throw new Error("Missing Flutterwave transaction reference");
  }

  const res = await fetch(
    `${BASE}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(
      reference,
    )}`,
    {
      headers: {
        Authorization: `Bearer ${secretKey()}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    },
  );

  const json = await res.json().catch(() => null);

  if (
    res.status === 401 ||
    res.status === 403 ||
    res.status === 429 ||
    res.status >= 500
  ) {
    throw new Error(
      `Flutterwave verify failed: ${
        json?.message ?? res.status
      }`,
    );
  }

  if (
    !res.ok ||
    json?.status !== "success" ||
    !json?.data
  ) {
    return null;
  }

  const transaction = json.data;

  if (transaction.tx_ref !== reference) {
    throw new Error(
      "Flutterwave transaction reference mismatch",
    );
  }

  const amount = Number(transaction.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid verified Flutterwave amount");
  }

  if (
    typeof transaction.currency !== "string" ||
    !transaction.currency.trim()
  ) {
    throw new Error("Invalid verified Flutterwave currency");
  }

  return {
    ...transaction,
    amount,
    currency: transaction.currency.trim().toUpperCase(),
  } as FlutterwaveVerified;
}