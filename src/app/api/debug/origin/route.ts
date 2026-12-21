import { trustedOrigins } from "@/lib/auth";

// TEMPORARY: delete this file once login works.
export async function GET(req: Request) {
  const h = req.headers;
  return Response.json({
    vercelEnv: process.env.VERCEL_ENV ?? null,
    betterAuthUrl: process.env.BETTER_AUTH_URL ?? null,
    appUrl: process.env.APP_URL ?? null,
    trustedOrigins,
    host: h.get("host"),
    forwardedHost: h.get("x-forwarded-host"),
    forwardedProto: h.get("x-forwarded-proto"),
  });
}