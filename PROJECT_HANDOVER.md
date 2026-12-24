https://zicodeflow.citadely.net/p/aEEaXzaEFkPOfJ_VgJ1J8yzvtG4_Ejr6# Project Handover

**Last updated:** 24 December 2026\
**Purpose:** Preserve project decisions and implementation status so
work can continue smoothly in another ChatGPT conversation.

## 1. Project direction

We are building a multi-user business management platform that helps
each business manage its clients, onboarding, proposals, invoices, and
payments.

The platform should support multiple businesses (tenants). Each business
must have its own profile, branding, payment instructions, and
client-facing documents.

The project is being developed locally. The exact repository path and
current configuration should be confirmed from the files supplied in the
active conversation before making configuration changes.

## 2. Current implementation status

-   The public invoice page syntax errors were corrected.
-   The accepted proposal page syntax errors were corrected.
-   The user ran TypeScript checks and confirmed those errors are gone.
-   The user confirmed that the initial currency settings and main
    client journey checks are working.
-   Manual-payment testing and payment reliability testing remain to be
    completed.
-   The next immediate task is to inspect the existing styling setup
    before implementing shared branding and navigation.

Do not assume unprovided source files, package versions, schema fields,
or current configuration.

## 3. Decisions already made

### 3.1 Branding

-   Every business/user should be able to configure its own logo and
    brand colours.
-   Zicoded's default brand direction is gold and charcoal.
-   Other businesses should be able to upload their own logo and choose
    their own colours.
-   Branding should appear consistently on onboarding forms, proposals,
    invoices, and other client-facing pages.
-   A proposal or invoice sent to a client must display the
    **sender/business owner's brand**, not the client's brand. The
    client's name and details identify the recipient.
-   Semantic status colours (for example, paid, failed, pending) should
    remain clear and should not be overwritten by arbitrary brand
    colours.

### 3.2 Navigation and layout

-   Business owners need consistent navigation to Dashboard, Clients,
    Onboarding, Proposals, Invoices, and Settings.
-   Client-facing pages need contextual navigation/breadcrumbs between
    the stages they are permitted to access.
-   Do not expose dashboard navigation or unrelated private routes to
    clients.
-   Improve page layout and responsive presentation while preserving
    existing functionality.

### 3.3 UI technology

-   Use shadcn/ui for accessible, reusable interface components where
    appropriate.
-   Use Tailwind CSS for layout, spacing, responsiveness, and styling.
-   Use CSS custom properties/design tokens for tenant-specific colours
    so the same components can render each business's branding.
-   Inspect the existing setup first; do not replace or reinitialize a
    working Tailwind/shadcn configuration unnecessarily.

### 3.4 Future payment and subscription model

Payment work is deliberately separated into two systems:

**A. SaaS subscription payments** - The platform owner (Zicoded)
collects subscription fees from businesses using the SaaS. - The
platform controls subscription plans, billing, renewals, cancellations,
and access restrictions. - Individual business users do not configure
the payment integration used to pay Zicoded.

**B. Each business's client payments** - Each business configures its
own payment preferences and payment instructions. - The platform
displays those details on that business's proposals and invoices. -
Manual payment details can include bank information and other supported
instructions. - Optional automated online payments may later use a
supported provider connection/marketplace or connected-account model. -
Do not ask users to paste secret API keys into ordinary profile fields.
Provider credentials and connection references must be handled securely.

**Future onboarding flow (not to implement yet):** 1. Business
information. 2. Brand identity (logo and colours). 3. Payment
preferences (currencies and accepted methods). 4. Bank/payment
instructions. 5. Optional connection to a supported online payment
provider. 6. Review and preview.

**Suggested future data separation (subject to inspection of the
existing Prisma schema):** - Business profile/user: business identity
and branding. - Business payment settings: bank details, currencies,
payment methods, and instructions. - Payment provider connection:
provider, connected-account reference, connection status, and securely
managed credentials. - SaaS subscription: the business's subscription
relationship with the platform.

Do not build subscription billing or provider connections now. Design
current schema and UI so they can be added cleanly later, without
prematurely implementing them.

## 4. Immediate next step

The assistant previously requested these files to inspect the existing
styling setup:

1.  `package.json`
2.  `src/app/globals.css` (or the actual global CSS file path)
3.  `components.json`

The user has not supplied these files yet. Once provided:

-   Check installed Next.js, Tailwind, and shadcn/ui versions and
    configuration.
-   Identify existing CSS variables and theme conventions.
-   Recommend only the necessary changes.
-   Then inspect the Prisma schema and relevant layouts/settings/pages
    before implementing tenant branding.

## 5. Planned implementation sequence

1.  Inspect `package.json`, global CSS, and `components.json`.
2.  Inspect `prisma/schema.prisma` and relevant existing business/user
    models.
3.  Add or adapt tenant branding fields only after confirming the
    current schema.
4.  Implement business branding settings (logo and colours).
5.  Create shared brand/theme utilities and reusable branded
    layout/header components.
6.  Add business-owner dashboard navigation.
7.  Add safe, contextual client-facing breadcrumbs/navigation.
8.  Apply sender-business branding to onboarding, proposal, and invoice
    pages.
9.  Add/adjust responsive shadcn/ui and Tailwind styling.
10. Test tenant isolation: one business must never see another
    business's logo, colours, or payment instructions.
11. Return to manual-payment and payment-reliability testing.
12. Update this handover document after each major implementation stage.

## 6. Payment testing still outstanding

Manual-payment display can be tested without sending money: - Confirm
the correct business bank/payment instructions appear. - Confirm the
correct currency and payment instructions appear on the relevant
invoice/proposal. - Confirm missing optional payment methods are handled
gracefully.

Online payment reliability should be tested using the provider's
sandbox/test mode where available: - Successful payment. - Failed or
cancelled payment. - Duplicate webhook delivery. - Invalid webhook
signature. - Duplicate payment/submission protection. - Correct
association of payment with the right business, proposal/invoice, and
client.

Do not use a real payment unless a specific test genuinely requires it
and the user knowingly chooses to do so.

## 7. Development preferences and constraints

-   Work incrementally and inspect existing code before proposing
    replacements.
-   When identifying a code problem, provide the concrete
    correction/code, not only a description.
-   Preserve working functionality and avoid unnecessary
    dependency/configuration changes.
-   Use the project's existing package manager and conventions after
    confirming them from the repository files.
-   The user prefers database-backed implementation.
-   For Prisma schema iteration, the user's established preference is
    `pnpm exec prisma db push` followed by `pnpm exec prisma generate`;
    do not use `prisma migrate dev` until the schema is considered
    final.
-   Do not add `export const runtime = "nodejs";` to new route
    suggestions.
-   Keep the handover document current, including files changed,
    decisions, commands run, test results, and exact next steps.

## 8. Change log

### 24 December 2026

-   Corrected syntax errors in the public invoice page and accepted
    proposal page; user confirmed TypeScript errors were resolved.
-   Agreed on sender-business branding for client-facing documents.
-   Agreed to add consistent dashboard navigation, contextual client
    breadcrumbs, and improved layouts.
-   Agreed to use shadcn/ui with Tailwind and CSS variables for dynamic
    business branding, after inspecting the existing setup.
-   Decided future SaaS subscription billing must be separate from each
    business's own client-payment settings.
-   Deferred actual subscription billing and payment-provider
    connections; future-proof the architecture without implementing
    those features now.

## 9. Dashboard navigation and payment settings — 24 December 2026

### Completed

- Added shared authenticated dashboard layout at `src/app/(dashboard)/layout.tsx`.
- Added responsive dashboard navigation for Dashboard, Onboarding, Proposals, Invoices and Payment Settings.
- Created dedicated list pages:
  - `src/app/(dashboard)/dashboard/submissions/page.tsx`
  - `src/app/(dashboard)/dashboard/proposals/page.tsx`
  - `src/app/(dashboard)/dashboard/invoices/page.tsx`
- Restored the shareable onboarding form URL on the submissions page.
- Updated the reusable `CopyLinkButton` to support both token-generated links and direct URLs.
- Applied the ZicodeFlow visual theme using Tailwind CSS and CSS variables.
- Updated Payment Settings with a payment setup overview.
- Created `src/components/payment-settings-overview.tsx`.
  - Saved bank account cards are clickable and expand to show their stored details.
  - Stablecoin wallet card is clickable and expands to show saved wallet details.
  - Unconfigured cards remain non-expandable.
  - Existing payment save actions and form logic are preserved.

### Current test status

- User confirmed the dashboard pages and navigation work.
- User confirmed the expandable payment overview implementation is working.
- TypeScript checks passed for the earlier dashboard page work.

## 10. Public onboarding header image — 24 December 2026

### Implementation

- Updated `src/app/(public)/onboarding/page.tsx` to display a static header image above the onboarding heading.
- Image filename: `zicoded.png`
- Expected location: `public/images/zicoded.png`
- Public image path: `/images/zicoded.png`
- Uses Next.js `Image` component.
- Responsive image sizing; no database storage required.
- Existing onboarding form submission logic, business slug lookup and contact email display are preserved.

### Branding limitation and future improvement

- The current image is the Zicoded header and will appear on all onboarding forms.
- Future tenant branding work should allow each business to upload its own logo, colours and onboarding header image.
- The onboarding page should then display the branding belonging to the business identified by its slug.

### Next implementation stage

Continue with tenant-specific business branding.

Before changing the database:

1. Inspect the current `prisma/schema.prisma`.
2. Identify existing User/business profile fields and relations.
3. Plan logo, brand colour and onboarding header fields without duplicating existing data.
4. Implement branding settings incrementally.
5. Ensure public onboarding, proposals and invoices use the correct sender/business branding.

Do not implement SaaS subscription billing or payment-provider connections at this stage.

Confirm the image exists at `public/images/zicoded.png` and run:

```powershell
npx tsc --noEmit
```
