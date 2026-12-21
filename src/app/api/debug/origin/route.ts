import { trustedOrigins } from "@/lib/auth";

// TEMPORARY: delete this file once login works.
const runtime = (k: string) => process.env[k] ?? null;

export async function GET(req: Request) {
  const h = req.headers;
  return Response.json({
    vercelEnv: process.env.VERCEL_ENV ?? null,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    configuredBetterAuthUrl: process.env.BETTER_AUTH_URL ?? null,
    runtimeBetterAuthUrl: runtime("BETTER_AUTH_URL"),
    runtimeAppUrl: runtime("APP_URL"),
    trustedOrigins,
    host: h.get("host"),
  });
}