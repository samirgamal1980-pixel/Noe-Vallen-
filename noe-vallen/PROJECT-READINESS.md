# NOE VALLEN platform: audit and delivery plan

This is a code-based snapshot and phased plan for the supplied project. It is not a legal review, production penetration test, hosting verification, or claim that all requirements in the master brief are complete.

## Audit snapshot

| Area | Verified in the repository | Gaps or not verified |
|---|---|---|
| Frontend and runtime | SvelteKit 2, Svelte 5, JavaScript, Vite, and the SvelteKit Node adapter. The package requires Node 20.19 or later. | Hostinger's active plan, deployed Node version, process count, and production build were not verified here. |
| Database and identity | Supabase Postgres, Supabase Auth and Storage. The app server uses a Postgres session-pooler connection; browser code does not query business tables directly. Timestamped SQL migrations enable RLS and revoke Data API access. | Production migration history, backup/restore, connection limits, and actual data quality need verification in the Supabase project. |
| Storefront | Product/collection pages, search, size/color variants, variant stock, image handling, cookie-backed bag, wishlist, editorial pages and reviews are present. | Product imagery/content, real stock, shipping terms, size/care information and legal pages need owner review before launch. |
| Checkout and orders | Server-side order creation recalculates the bag, validates shipping and locks variant rows while checking stock. Orders, line-item snapshots and order events are stored. Customers can view their own orders by account or a secret order key; Admin has an order view. Local changes now reserve inventory in the database when a pending shop order is created, consume that reservation on payment, and release it on cancellation/expiry. | Shop orders use WhatsApp and are marked paid manually after the owner verifies funds. Hosted provider links are optional for bespoke orders, not a complete automatic shop checkout. The migration backfills older unpaid orders only when all their stock is available; a payment arriving for an unreserved legacy order with no available stock is recorded as paid and flagged for owner review. Stock migration and SQL acceptance script still require staging execution. |
| Customer account | Supabase login, registration, password recovery, account details, order list, bespoke requests, wishlist and account deletion are implemented. | Saved addresses, returns/exchanges, session management, MFA, customer data export and a full support message history are not present or not verified. |
| Administration | Owner/staff roles, role-aware navigation, products, orders, content, messages, newsletter, team and finance pages exist. Visitors are owner-only. | Staff currently share a broad admin role rather than granular resource permissions. Audit coverage is limited; do not grant staff access until each screen/action is reviewed. |
| Finance and marketing | Owner-managed expenses and sales/cost snapshots exist. Newsletter sign-up uses confirmation/unsubscribe flows. | Finance is explicitly an operational cash view, not accounting/tax reporting. Campaign management, attribution, customer segmentation and automation are not implemented. |
| Privacy analytics | First-party visitor counting is being added: analytics consent gates collection; the identifier is random; withdrawal deletes that browser's visitor rows; IPs and page URLs are not stored. | This is daily/monthly unique-browser counting only—not sessions, page views, funnels or attribution. Legal review of cookie/retention disclosures is still needed. The new migration must be applied before deploying its code. |
| Email, jobs and operations | SMTP is configurable. The app starts payment checks, stock alerts and cleanup jobs from the Node process. | Actual email delivery/reset-link behavior, monitoring/alerting, backup restoration, and Hostinger's long-running process behavior need live verification. Multiple app instances could run duplicate in-process jobs. |
| Tests | `npm run build` succeeds for the current worktree. | No automated test files or test script were found. A successful build does not verify checkout, payment, authorization, privacy consent or database migrations. |

## Retained architecture

Keep the existing visual design and stack. Replacing this with Laravel/React or redesigning the storefront would add migration risk without solving a demonstrated limitation.

```mermaid
flowchart LR
  Browser[Storefront, account and admin UI] --> App[SvelteKit Node modular monolith]
  App --> Auth[Supabase Auth]
  App --> DB[(Supabase Postgres)]
  App --> Storage[Supabase Storage]
  App --> Mail[Configured SMTP]
  App --> Pay[Optional payment provider]
  DB --> Orders[Orders, items and events]
  DB --> Catalog[Products, variants and stock]
  DB --> Ops[Settings, content, expenses and messages]
  DB --> Analytics[Consent-based anonymous visitor days]
```

Keep domain logic in the existing server modules and SvelteKit route handlers. Continue to enforce permissions in server loaders/actions, use parameterized SQL and migrations, and use the existing CSS/components for new screens. Keep analytics identifiers separate from customer profiles and transactional order truth.

## Existing schema and migration sequence

The current schema already has profiles, products, categories/collections, product images, variants, orders, order items/events, wishlists, subscribers, stock alerts, contact messages, bespoke requests/images and settings. The finance migration adds costs, cost snapshots, refund timestamps, expenses and expense audit events. The visitor migration adds date-level anonymous visitor rows.

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  PRODUCTS ||--o{ VARIANTS : offers
  PRODUCTS ||--o{ PRODUCT_IMAGES : displays
  AUTH_USERS o|--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : contains
  ORDERS ||--o{ ORDER_EVENTS : records
  AUTH_USERS ||--o{ WISHLIST : saves
  PRODUCTS ||--o{ WISHLIST : saved_as
  EXPENSES ||--o{ EXPENSE_EVENTS : audits
```

On a new database, apply migrations in timestamp order. On an existing database, check which migrations have already run and apply only the missing ones; take a backup first. Never rerun the initial schema migration on a live project.

## Current access model

| Role | Current access |
|---|---|
| Customer | Own account and orders; storefront features |
| Staff | General `/admin` access to operational/content areas |
| Owner | Staff access plus finance, team management and visitor analytics |

The server denies customer access to `/admin`. The UI hides owner-only links, but backend authorization remains the security boundary. Granular staff roles and permissions are a priority before adding more staff.

## Risks and launch dependencies

| Priority | Risk | Safe next step |
|---|---|---|
| Critical | The stock-reservation code/migration is local only; until migration and code are deployed together, the current deployed checkout can still accept competing unpaid orders. Older unpaid orders that cannot be fully reserved may require owner intervention if paid. | Apply the migration in staging, run `supabase/tests/stock_reservations.sql`, verify concurrent last-item checkout and expiry/cancellation, review outstanding unpaid orders, then deploy migration and app together. |
| High | Shop payment is manual WhatsApp/bank transfer verification, not an automatically verified hosted checkout. | Confirm merchant eligibility and choose a supported shop payment flow; keep manual payments clearly pending until independently verified. |
| High | Staff permissions are coarse. | Introduce least-privilege permissions and server-side checks before onboarding staff beyond trusted operators. |
| High | Legal, shipping and return content may still be placeholder/demo text. | Replace and legally review policies, delivery destinations, taxes and return rules for actual markets. |
| High | Production deployment, SMTP delivery, database backups and restore have not been verified in this workspace. | Verify in staging, run a restore test, and perform a no-real-customer-data end-to-end order test. |
| Medium | In-process jobs depend on a continuously running Node process and can duplicate across multiple instances. | Confirm one active instance or move scheduled work to a supported external scheduler with idempotent jobs. |
| Medium | `csrf.checkOrigin` is disabled in SvelteKit configuration to allow provider webhooks; a custom form-origin check is present. The build warns that this setting is deprecated. | Preserve webhook behavior while migrating to the supported trusted-origin configuration and add route-level CSRF tests. |
| Medium | Visitor analytics only reports opted-in unique browser identifiers; consent refusal, cleared cookies and cross-device use reduce counts. | Keep reports labeled as consented browser counts; do not treat them as people, conversion attribution or complete traffic. |

## Phased backlog

### MVP: safe real orders

1. Validate stock reservation/release against staging migrations and concurrent checkouts.
2. Decide and configure the actual shop payment method. Verify provider webhooks, duplicate delivery, amount/currency matching, failed payments and owner-confirmed offline payments.
3. Exercise one complete staging order: catalog → variant → bag → checkout → verified payment → order email → customer order page → Admin fulfillment.
4. Add automated tests for stock concurrency, bag totals, order ownership, payment idempotency and role restrictions.
5. Replace demo catalog/policies and verify SMTP, shipping and returns before production marketing.

### Next release: customer care and operations

1. Granular staff permissions, authorization tests and audited role changes.
2. Returns/exchanges, support ticket assignment/history, saved addresses and customer privacy export/deletion workflows.
3. Admin filters/exports with permission checks; audit log for sensitive changes.
4. Consent-aware event analytics and funnel reports only after event definitions, retention and privacy review are approved.
5. Email delivery monitoring, external scheduled jobs, backup/restore runbook and production alerting.

### Advanced, only when justified

Campaign/UTM attribution, marketing automation, customer segments, loyalty, warehouse/supplier workflows, localization, AI-assisted insights and optional session replay. Integrate external providers only after the owner supplies configuration through the hosting secret store and gives the required consent/legal review.

## Hosting and release plan

The repository targets a Node.js web app (`adapter-node`), and the launch guide describes Hostinger Node hosting with Node 22 and Supabase Session Pooler. This is a documented deployment target, not proof that the owner's current Hostinger plan supports the required Node process, jobs, memory or uptime. Verify those capabilities in hPanel before launch.

Develop and validate changes locally or in a separate staging Supabase project. Back up production before schema changes. Apply each migration once, deploy the matching app version, then smoke-test public routes and protected owner/staff/customer routes. Keep rollback instructions for both app version and compatible database changes. Do not run payment tests with real customer data or real funds.

## Acceptance gates

- Build and focused automated tests pass; migration applies cleanly to a staging copy.
- Two concurrent checkouts cannot oversell the last variant; an expired/cancelled reservation restores available stock exactly once.
- Only the account owner can use owner-only finance, team and visitor functions; customers cannot access another customer's order.
- Payment status comes from a verified provider event or an explicitly audited manual verification, never a browser return alone.
- Analytics remains off until consent, stops on withdrawal, and reports its date range, definition and data freshness.
- A staging purchase, customer order view, owner fulfillment flow, email delivery and backup restore are demonstrated before production launch.

## Current worktree status

The visitor-reporting and stock-reservation slices, their migrations, and a rollback-safe stock SQL acceptance script are present locally. `npm run build` passes, but the SQL acceptance script has not been run against staging and the migrations have not been applied to production. This work has not been deployed. The root `README.md` was already staged before this work and is intentionally not part of these changes.
