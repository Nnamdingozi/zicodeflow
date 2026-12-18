import "server-only";
import crypto from "node:crypto";

const TOLERANCE_SECONDS = 300;

/** New scheme: Paystack-Signature header, signed with the whsec_ signing secret. Returns the key id or null. */
export function verifyPaystackSignature(
  rawBody: Buffer,
  header: string | null,
  secrets: string[],
  now = Math.floor(Date.now() / 1000),
): string | null {
  if (!header) return null;

  let t: number | null = null;
  const entries: { kid: string; hex: string }[] = [];
  for (const part of header.split(",")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === "t") {
      if (t !== null || !/^[0-9]+$/.test(value)) return null;
      t = Number(value);
    } else if (key === "v1") {
      const j = value.indexOf(":");
      if (j !== -1) entries.push({ kid: value.slice(0, j), hex: value.slice(j + 1) });
    }
  }
  if (t === null || entries.length === 0) return null;
  if (Math.abs(now - t) > TOLERANCE_SECONDS) return null;

  for (const secret of secrets) {
    const expected = crypto.createHmac("sha512", secret).update(`${t}.`).update(rawBody).digest();
    for (const { kid, hex } of entries) {
      if (!/^[0-9a-f]{128}$/.test(hex)) continue;
      if (crypto.timingSafeEqual(expected, Buffer.from(hex, "hex"))) return kid;
    }
  }
  return null;
}

/** Old scheme: X-Paystack-Signature, HMAC-SHA512 of the raw body keyed with your secret key. */
export function verifyLegacySignature(rawBody: Buffer, header: string | null, secretKey: string) {
  if (!header) return false;
  const received = header.trim().toLowerCase();
  if (!/^[0-9a-f]{128}$/.test(received)) return false;
  const expected = crypto.createHmac("sha512", secretKey).update(rawBody).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(received, "hex"));
}