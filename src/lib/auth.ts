import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";

const clean = (u?: string) => (u ?? "").trim().replace(/\/+$/, "");

const siteUrl = clean(process.env.BETTER_AUTH_URL) || clean(process.env.APP_URL);

export const trustedOrigins = Array.from(
  new Set(
    [
      clean(process.env.BETTER_AUTH_URL),
      clean(process.env.APP_URL),
      process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "",
    ].filter(Boolean),
  ),
);

export const auth = betterAuth({
  baseURL: siteUrl || undefined,
  trustedOrigins,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Sign-up is closed by default: only people you invite should get an account.
    // Set ALLOW_SIGNUP=true (locally or on Vercel) only while creating an account.
    disableSignUp: process.env.ALLOW_SIGNUP !== "true",
    minPasswordLength: 10,
  },
  plugins: [nextCookies()], // must be last: lets server actions set the session cookie
});