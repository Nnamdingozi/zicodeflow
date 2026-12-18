import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Sign-up is closed by default: only you should be able to create an account.
    // To create your owner account (Step 3D) we temporarily set ALLOW_SIGNUP=true in .env.
    disableSignUp: process.env.ALLOW_SIGNUP !== "true",
    minPasswordLength: 10,
  },
  plugins: [nextCookies()], // must be last: lets server actions set the session cookie
});