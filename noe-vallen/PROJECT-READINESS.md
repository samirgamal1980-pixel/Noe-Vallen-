# NOE VALLEN platform: audit and delivery plan

This is a code-based snapshot and phased plan for the supplied project. It is not a legal review, production penetration test, hosting verification, or claim that all requirements in the master brief are complete.

## Pending website-wide visibility

Website-wide hiding is implemented for staging behind `STOREFRONT_VISIBILITY_ENABLED=true`. Menu restoration can preserve nested link switches or show all links in a branch; it does not restore content hidden by other rules or change publication statuses. Keep the flag disabled in production until the staging hierarchy, sitemap, and concurrent checkout checks pass. The visibility migration installs database triggers even when the flag is off.

When enabled for isolated tests, hidden destinations are also filtered from section links, navigation stories, announcements, journal listings and the sitemap. Settings, site and category-count caches are bypassed while the flag is enabled so edits by another app process do not leave stale visibility results.

When a split-panel or collection-stories section has one visible item, its layout expands to fill the available width on desktop; the original layout returns when items are restored.

Staging checks covered nested and overlapping rules (`supabase/tests/storefront_visibility.sql`), direct page and product routes, the sitemap, cross-process menu cache changes, stock reservations, and actual checkout/visibility races in both lock orders. Privacy and terms pages remain accessible when their menu links or parent pages are hidden, but must still be published. Some hardcoded and rich-text links can still point to hidden destinations and need review before enabling production. Existing hidden menu items, entire hidden menus, and hidden product or collection sections would immediately become website-wide hide rules when enabled; review them first. Drafts must remain unpublished. The isolated checks are not a substitute for a full staging checkout test or a tested backup restore.

## Pending dashboard expansion

The expanded dashboard, discount checkout, local country lookup and renewed analytics consent are local changes, not yet deployed. The new migration and checkout require a backup and staging verification before release. Local checks covered the migration sequence, consent withdrawal, per-currency reporting, and simultaneous discount/stock reservations against an isolated PostgreSQL database; the authenticated production-like UI, actual hosting configuration, privacy review and full staging checkout still require verification.

## Audit snapshot

| Area | Verified in the repository | Gaps or not verified |
|---|---|---|
| Frontend and runtime | SvelteKit 2, Svelte 5, JavaScript, Vite, and the SvelteKit Node adapter. The package requires Node 20.19 or later. | Hostinger's active plan, deployed Node version, process count, and production build were not verified here. |
| Database and identity | Supabase Postgres, Supabase Auth and Storage. The app server uses a Postgres session-pooler connection; browser code does not query business tables directly. Timestamped SQL migrations enable RLS and revoke Data API access. Production migrations, including analytics and roles, are applied. | A private production dump was validated, but restore has not been tested. Connection limits and actual data quality still need verification. |
| Storefront | Product/collection pages, search, size/color variants, variant stock, image handling, cookie-backed bag, wishlist, editorial pages and reviews are present. | Product imagery/content, real stock, shipping terms, size/care information and legal pages need owner review before launch. |
| Checkout and orders | Server-side order creation recalculates the bag, validates shipping and locks variant rows while checking stock. Orders, line-item snapshots and order events are stored. Customers can view their own orders by account or a secret order key; Admin has an order view. Production code reserves inventory when a pending shop order is created, consumes the reservation on payment, and releases it on cancellation/expiry. | Shop orders use WhatsApp and are marked paid manually after the owner verifies funds. Hosted provider links are optional for bespoke orders, not a complete automatic shop checkout. The migration backfills older unpaid orders only when all their stock is available; a payment arriving for an unreserved legacy order with no available stock is recorded as paid and flagged for owner review. Run the stock SQL acceptance and concurrency tests in staging. |
| Customer account | Supabase login, registration, password recovery, account details, order list, bespoke requests, wishlist and account deletion are implemented. | Saved addresses, returns/exchanges, session management, MFA, customer data export and a full support message history are not present or not verified. |
| Administration | Owner, Super Admin, Store Manager, Marketing Manager and Support Agent roles have route-level server authorization; owner-only finance/team/settings/demo pages and audited owner-managed role changes are enforced. The production role migration is applied. | There is no audit-log viewer yet. Role and route behavior has focused tests, but a full production authorization test matrix has not been run. |
| Finance and marketing | Owner-managed expenses and sales/cost snapshots exist. Newsletter sign-up uses confirmation/unsubscribe flows. | Finance is explicitly an operational cash view, not accounting/tax reporting. Campaign management, attribution, customer segmentation and automation are not implemented. |
| Privacy analytics | Analytics consent gates visitor, page and product view events; a random first-party browser ID supports daily/monthly counts. Raw IPs are stored only with both Analytics and Marketing consent, cleared after 365 days, and event rows are removed after 400 days. Consent withdrawal deletes the visitor's analytics history or clears its IPs. The production migration is applied and Hostinger's confirmed `x-forwarded-for`/depth-1 settings are configured. | Reports are aggregate page/product counts, not identities, sessions, funnels or attribution. The app does not display IPs. Have the privacy policy and retention disclosures legally reviewed for the countries where the shop operates. |
| Email, jobs and operations | SMTP is configurable. The app starts payment checks, stock alerts and cleanup jobs from the Node process. | Actual email delivery/reset-link behavior, monitoring/alerting, backup restoration, and Hostinger's long-running process behavior need live verification. Multiple app instances could run duplicate in-process jobs. |
| Tests | `npm run build` and the focused `node --test src/lib/admin-permissions.test.js` role checks pass. | No broader automated suite exists. Builds and helper tests do not verify checkout, payment, production authorization, consent withdrawal or database migrations. |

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
  DB --> Analytics[Consented visitor days and page/product views]
```

Keep domain logic in the existing server modules and SvelteKit route handlers. Continue to enforce permissions in server loaders/actions, use parameterized SQL and migrations, and use the existing CSS/components for new screens. Keep analytics identifiers separate from customer profiles and transactional order truth.

## Existing schema and migration sequence

The current schema already has profiles, products, categories/collections, product images, variants, orders, order items/events, wishlists, subscribers, stock alerts, contact messages, bespoke requests/images and settings. The finance migration adds costs, cost snapshots, refund timestamps, expenses and expense audit events. The visitor migration adds date-level visitor rows; the analytics/roles migration adds page/product events, consented IP storage, the role audit log and role constraints.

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

| Role | Admin access |
|---|---|
| Customer | Own account and orders; storefront features |
| Support Agent | Orders and customer messages |
| Store Manager | Orders, atelier requests, products, collections, reviews and messages |
| Marketing Manager | Content, newsletter, reviews and aggregate visitor/page/product reports |
| Super Admin | All operational/content areas and aggregate reports, but not finance, team, settings or demo controls |
| Owner | All admin areas, including finance, team/role changes, settings and demo controls |

The server denies unauthorized roles on every `/admin` route, including form actions and media endpoints. The UI also hides unavailable areas, but server authorization remains the security boundary. Existing `staff` profiles are converted to Store Manager by the role migration.

## Risks and launch dependencies

| Priority | Risk | Safe next step |
|---|---|---|
| High | Stock-reservation code and migration are deployed, but the staging SQL acceptance/concurrency tests have not been run. Older unpaid orders that could not be fully reserved may require owner intervention if paid. | Run `supabase/tests/stock_reservations.sql` and concurrent last-item/expiry tests in staging; review outstanding unpaid orders and any reservation shortfall. |
| High | Shop payment is manual WhatsApp/bank transfer verification, not an automatically verified hosted checkout. | Confirm merchant eligibility and choose a supported shop payment flow; keep manual payments clearly pending until independently verified. |
| Medium | Role changes are audited, but there is no admin audit-log viewer. | Add an owner-only audit viewer and review role changes through the database until then. |
| High | Legal, shipping and return content may still be placeholder/demo text. | Replace and legally review policies, delivery destinations, taxes and return rules for actual markets. |
| High | The production release and Visitors & views route were smoke-tested; SMTP delivery and backup restoration remain unverified. | Verify email delivery, run a restore test, and perform a no-real-customer-data end-to-end order test. |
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

1. Owner-only audit-log viewer and broader authorization tests for the deployed granular roles.
2. Returns/exchanges, support ticket assignment/history, saved addresses and customer privacy export/deletion workflows.
3. Admin filters/exports with permission checks; audit log for sensitive changes.
4. Add conversion/funnel attribution only after event definitions, retention and privacy review are approved.
5. Email delivery monitoring, external scheduled jobs, backup/restore runbook and production alerting.

### Advanced, only when justified

Campaign/UTM attribution, marketing automation, customer segments, loyalty, warehouse/supplier workflows, localization, AI-assisted insights and optional session replay. Integrate external providers only after the owner supplies configuration through the hosting secret store and gives the required consent/legal review.

## Hosting and release plan

The repository targets a Node.js web app (`adapter-node`), and the launch guide describes Hostinger Node hosting with Node 22 and Supabase Session Pooler. This is a documented deployment target, not proof that the owner's current Hostinger plan supports the required Node process, jobs, memory or uptime. Verify those capabilities in hPanel before launch.

Develop and validate changes locally or in a separate staging Supabase project. Back up production before schema changes. Apply each migration once, deploy the matching app version, then smoke-test public routes and protected owner/staff/customer routes. Keep rollback instructions for both app version and compatible database changes. Do not run payment tests with real customer data or real funds.

## Acceptance gates

- Build and focused automated tests pass; migration applies cleanly to a staging copy.
- Two concurrent checkouts cannot oversell the last variant; an expired/cancelled reservation restores available stock exactly once.
- Only the owner can use finance, team, settings and demo controls; each admin role is restricted to its assigned sections, and customers cannot access another customer's order.
- Payment status comes from a verified provider event or an explicitly audited manual verification, never a browser return alone.
- Analytics remains off until consent, stops on withdrawal, and reports its date range, definition and data freshness.
- A staging purchase, customer order view, owner fulfillment flow, email delivery and backup restore are demonstrated before production launch.

## Current worktree status

The analytics/roles migration was applied to production after validating a private database dump; Hostinger's confirmed `ADDRESS_HEADER=x-forwarded-for` and `XFF_DEPTH=1` are configured. Commit `3a7c94b` is deployed with auto-deployment enabled; the homepage and owner Visitors & views route returned HTTP 200. The production Visitors & views report is available at `/admin/visitors`. Staging acceptance tests, SMTP verification, backup restoration, and legal review remain outstanding. The root `README.md` was already staged and the app `.gitignore` was already modified before the release; both were intentionally left out of the release commit.
