# Zicode Flow: Project Documentation

A lean client-lifecycle app for Zicode (Squarespace design): onboarding, proposal,
Paystack deposit, invoice, automated follow-ups, feedback.

## Index
- [00 Decision log](./00-decision-log.md)
- [01 Foundation](./01-foundation.md)
- [02 Schema](./02-schema.md)
- [03 Auth](./03-auth.md)

## Conventions
- Money is stored as integer minor units (kobo / cents).
- Every top-level table carries `userId` (multi-tenant ready).
- The Paystack webhook is the source of truth for payment status.
- Business logic lives in `src/server/services`.
- Secrets live in `.env` (git-ignored). Never commit it.
- Prisma is pinned to 7.10.1; always install it with an explicit version.