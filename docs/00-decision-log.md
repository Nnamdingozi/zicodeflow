# Decision Log

| # | Date | Decision | Reason |
|---|------|----------|--------|
| 1 | 2026-12-14 | Paystack account is NGN-only; clients see their own currency, server converts to NGN | Paystack can't charge other currencies on this account |
| 2 | 2026-12-14 | Store the FX rate and both amounts on every payment | Receipts and disputes must be reproducible |
| 3 | 2026-12-14 | Webhook (not redirect) confirms payment | Client may close the tab after paying |
| 4 | 2026-12-14 | Amounts as integer minor units | Avoid floating-point errors |
| 5 | 2026-12-14 | `userId` on all rows from day one | Subscriptions and multi-user later without a rewrite |
| 6 | 2026-12-14 | Virtual cards (Wise, Payoneer, Revolut, etc.) via Paystack card channel | No separate integration; test with real cards |
| 7 | 2026-12-14 | Int minor units, with a ~21.4M single-charge ceiling in kobo | Revisit (BigInt) if a single charge could exceed it |
| 8 | 2026-12-14 | Pin Prisma 7 (`prisma@7.10.1`, `@prisma/client@7.10.1`); avoid Prisma 8 RC | Prisma 8 is a release candidate with a new schema/query API |
| 9 | 2026-12-14 | Use `@prisma/adapter-pg` instead of `@prisma/adapter-neon` | Neon adapter (WebSockets) failed on this machine; pg adapter uses plain TCP and works with Neon |
| 10 | 2026-12-14 | Use `prisma db push` during development | Schema still changing; switch to migrations (with baseline) before launch |
| 11 | 2026-12-14 | `AutomationRun` dedupes with a single `dedupeKey` unique field | Postgres treats NULLs as distinct, so a composite unique with nullable columns would not block duplicates |
| 12 | 2026-12-14 | One `.env` file for secrets (not `.env.local`) | Prisma CLI and Next.js both read it; git-ignored |
| 13 | 2026-12-15 | Better Auth (email + password) instead of Auth.js | Auth.js v5 still beta; Better Auth has a built-in Prisma adapter and plugins for subscriptions later |
| 14 | 2026-12-15 | Sign-up disabled unless `ALLOW_SIGNUP=true` | Single-owner app; prevents strangers registering |
| 15 | 2026-12-15 | Session re-checked in every protected page; `proxy.ts` is only an early redirect | A cookie-only check in the proxy is not a security boundary |