# 01 Foundation

## Goal
Set up project structure, env validation, money utilities and the docs system.

## What we built
- Folder structure with `(public)` and `(dashboard)` route groups and a services layer
- `src/lib/env.ts`: zod-validated environment (server-only)
- `src/lib/money.ts`: minor-unit helpers and the 50/50 split
- Docs system in `/docs`

## Key files
- `src/lib/env.ts`
- `src/lib/money.ts`
- `docs/*`

## Decisions
See decision log #1 to #7 and #12.

## How to test
- `npx tsc --noEmit` is clean
- Remove `DATABASE_URL` from `.env`: the app fails with a clear env error

## Gotchas
- Windows PowerShell: do not use `mkdir -p` or `\` line continuation (bash only).
- Use the pooled Neon URL for `DATABASE_URL` and the direct URL for `DIRECT_URL`.
- Never import `env.ts` in a client component (it is server-only).
- We use a single `.env` file, not `.env.local`.