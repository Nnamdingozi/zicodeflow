import type { NextConfig } from "next";

// On Vercel production builds, force the live address so a misconfigured
// environment variable can never point links or login at localhost.
// If you ever change your domain, update this one line.
const PRODUCTION_URL = "https://zicodeflow.citadely.net";
const onVercelProduction = process.env.VERCEL_ENV === "production";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  env: onVercelProduction
    ? { APP_URL: PRODUCTION_URL, BETTER_AUTH_URL: PRODUCTION_URL }
    : {},
};

export default nextConfig;