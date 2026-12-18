import "server-only";
import { randomBytes } from "node:crypto";

/** Unguessable token for public links such as /p/[token]. */
export function newToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}