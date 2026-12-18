# 03 Authentication (Better Auth)

## Goal
Only the owner can reach the dashboard. Client-facing pages stay public via tokenised links.

## What we built
- Better Auth with email and password, Prisma adapter (`src/lib/auth.ts`)
- API route `src/app/api/auth/[...all]/route.ts`
- Browser client `src/lib/auth-client.ts`
- Login page `src/app/(public)/login/page.tsx`
- Dashboard page that re-checks the session, plus a sign-out button
- `src/proxy.ts`: early redirect for `/dashboard/*` when there is no session cookie
- Prisma: `User` adapted for Better Auth, plus `Session`, `Account`, `Verification`

## Key decisions
- Better Auth over Auth.js v5 (v5 never left beta; maintenance moved to the Better Auth team)
- Sign-up closed by default: `disableSignUp` unless `ALLOW_SIGNUP=true`
- The proxy is NOT the security boundary: every protected page and server action must call
  `auth.api.getSession({ headers: await headers() })` and redirect if it is null

## How the owner account was created
1. Deleted the seeded User row (no data yet)
2. Set `ALLOW_SIGNUP=true`, restarted, used a temporary `/signup` page
3. Deleted the page, removed the flag, restarted
4. Set `slug` and `businessName` directly in the database

## How to test
- `/api/auth/ok` returns `{"ok":true}`
- Signed out, `/dashboard` redirects to `/login`
- Sign in reaches the dashboard; sign out returns to `/login`
- `/signup` returns 404

## Gotchas
- `.env` is only read at startup: restart `npm run dev` after changing it
- PowerShell: pasting several `Read-Host` lines at once swallows the later prompts
- `User.slug` is optional because Better Auth does not know about it
- Next.js 16: `proxy.ts` replaces `middleware.ts`; do not keep both