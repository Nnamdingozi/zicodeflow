# 02 Database Schema

## Goal
Model the full lifecycle: onboarding, proposal, payment, invoice, automations, feedback.

## What we built
- `prisma/schema.prisma`: User, Client, OnboardingSubmission, Proposal, ProposalItem,
  DeclineReason, Invoice, Payment, AutomationRun, Feedback, status enums, and the
  Better Auth tables (Session, Account, Verification).
- `prisma.config.ts`: points the Prisma CLI at `DIRECT_URL`.
- `src/lib/db.ts`: Prisma client singleton using `@prisma/adapter-pg`.
- `prisma/seed.ts`: original owner seed (superseded by Better Auth sign-up).
- Neon project `zicodeflow` (pooled URL = `DATABASE_URL`, direct URL = `DIRECT_URL`).

## Key decisions
See decision log #4, #5, #7 to #12.

## Setup from scratch
1. `npm i -D prisma@7.10.1 --save-exact`
2. `npm i @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg dotenv --save-exact`
3. Fill `.env` with `DATABASE_URL` (pooled) and `DIRECT_URL` (direct).
4. `npx prisma db push`, then `npx prisma generate`

## How to test
- `npx prisma validate` passes
- `npx prisma studio` shows all tables

## Gotchas
- Unpinned `npm i prisma` installs the Prisma 8 release candidate, which breaks this setup.
- If the Prisma 8 CLI ever ran: delete `prisma7.config.ts` and the `postinstall`
  script (`prisma skills sync`), and make sure `prisma.config.ts` uses `defineConfig`.
- Prisma 7: `generate` is a separate step; `db push` does not run it.
- `@prisma/adapter-neon` threw a WebSocket ErrorEvent here; use `@prisma/adapter-pg`.
- `sslmode=require` prints a pg security notice; `sslmode=verify-full` silences it.
- `User.slug` is optional because Better Auth does not know about it.
- Generated client lives in `src/generated` (git-ignored).