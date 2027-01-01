# NOE VALLEN: launch guide (SvelteKit + Supabase on Hostinger)

This guide takes the shop from this folder to a live site:

- **Supabase** holds the database, the customer accounts and the photographs.
- **Hostinger** runs the SvelteKit app as a Node.js web app.
- **WhatsApp** handles shop payment instructions; Mollie or Stripe can handle bespoke payment links.
- **A mailbox on your domain** sends the emails.

Allow about an hour. Nothing here needs a credit card until you choose a payment provider and a hosting plan.

## What you get

- **The shop.** Home, Women and Men pages, collections with filters and sorting, product pages with colours, sizes and a size guide, search, the bag, wishlist, recently viewed pieces and the journal.
- **Checkout.** Shop checkout opens WhatsApp with order details: InstaPay instructions for Egypt and bank-transfer instructions internationally. Payments are manually verified. Variant inventory is reserved when the order is placed, released on cancellation/expiry, and deducted from on-hand stock when paid.
- **Customer accounts.** Orders, bespoke requests, wishlist, password reset and account deletion.
- **The bespoke dress service.** An eight-step request form with private reference images and private measurements.
- **The atelier desk.** Nine statuses, internal notes, quotations split into deposit and final payment, and payment links.
- **Newsletter.** Sign-ups are confirmed by email, and you can export them as a CSV file.
- **Languages.** English is the default; a local manual Arabic pack translates common interface labels without an external translation service or usage fees. Product and editorial copy may remain in English until separately translated.
- **Back-in-stock emails, contact form and reviews.** Reviews come from verified buyers only, after your team publishes them.
- **Role-based Admin at `/admin`.** Owner, Super Admin, Store Manager, Marketing Manager and Support Agent access only their assigned areas. The owner controls team roles, finance, percentage discounts, sales goals and integration status. The overview separates sales by currency and shows consent-based audience and saved-bag estimates.

## 1. Create the Supabase project

1. At supabase.com, create a project. Pick the region closest to your customers (for the Netherlands, a European one). Write the database password down.
2. **Create the tables.**
   1. Open **SQL Editor → New query**.
   2. Run every migration in `supabase/migrations/` in timestamp order, once each, including `20261229160000_dashboard_analytics_discounts.sql`. Verify the complete sequence in a separate staging database first.

   The initial migration creates:
   - the tables (every one locked against the public Data API);
   - the account trigger;
   - the two storage buckets: `media`, which is public and holds your photographs, and `bespoke`, which is private and holds the customers' reference images.

   The finance migration adds optional product costs, order cost snapshots, refund timestamps, and owner-managed audited expenses.

   The visitor migration adds daily and monthly visitor counts. Analytics is recorded only after Analytics consent; it stores a random first-party visitor ID and visit date.

   The analytics/roles migration adds page/product view events and granular admin roles, changes existing `staff` accounts to the least-privilege `store_manager` role, and adds a role-change audit log. Page paths and product views are recorded only after Analytics consent. A raw IP address is added to an event only when Marketing consent is also enabled; daily server cleanup clears IPs after 365 days and deletes view events after 400 days. Withdrawing Analytics deletes that browser's visitor and view history; withdrawing Marketing clears that browser's stored IP addresses.

   The dashboard migration adds inactive-by-default discount codes, order discount snapshots, optional monthly goals, and additional consent-based analytics. It creates **no discount codes**. Apply it before deploying the matching application: checkout now writes the new order columns. Existing Analytics opt-ins are asked again before the expanded collection begins. Orders requested are not counted as paid until payment is confirmed. Inactive bags are estimates for consenting visitors after seven days without activity, excluding submitted order requests; the customer's bag is not removed. Bag snapshots expire after 30 days, and other analytics records after 400 days. Withdrawing Analytics removes the browser's new records too.

   The checkout-reminder migration adds a separate account email opt-in, browser-specific activity timestamps, and delivery attempts. Existing customers remain opted out. It does not link anonymous analytics to an account or store bag contents for reminders. Have the privacy disclosure and consent reviewed for the countries you serve.

   Before enabling Marketing consent in production, configure `ADDRESS_HEADER` and `XFF_DEPTH` for Hostinger's trusted reverse-proxy chain. The app refuses to store marketing IPs in production if `ADDRESS_HEADER` is unset. Never trust a forwarding header unless the hosting proxy controls it. Review and legally validate the privacy policy before collecting this data.

   The stock migration tracks reserved quantities separately from on-hand inventory, prevents unpaid orders from overselling available variants, consumes reservations on payment and releases them on cancellation or expiry. It backfills existing unpaid orders only where stock is available; any older unpaid order that cannot be reserved is flagged for owner review if payment later arrives. Test it in staging with `supabase/tests/stock_reservations.sql` before deploying the matching application code.

   For an existing installation, do not rerun migrations it already has. Back up the database, then apply only the newer timestamped files before deploying code that uses them.
3. **Collect the keys and the connection string.**
   - Under **Project Settings → API Keys**, copy:
     - the **Project URL**;
     - the **Publishable key** (`sb_publishable_…`);
     - the **Secret key** (`sb_secret_…`). Keep the secret key private.
   - At the top of the dashboard, press **Connect** and choose **Session pooler**.
     - Copy the connection string and put your database password in it. It works over IPv4 and keeps a steady connection for a server like this one.
4. **Set the addresses.** Open **Authentication → URL Configuration**.
   - **Site URL:** your address, for example `https://www.noevallen.com`.
   - **Redirect URLs:** add `https://www.noevallen.com/auth/confirm`. For local work, also add `http://localhost:5173/auth/confirm`.
5. **Connect your mailbox.** Open **Authentication → Emails → SMTP Settings**.
   - Switch on custom SMTP and enter your mailbox from step 3 below.
   - Supabase's own email service sends only a few emails an hour and only to your team, so customers' confirmation and password emails need this.
6. **Recommended: change two email templates** (**Authentication → Emails → Templates**). Their links then work even when a customer opens the email on another device:
   - **Confirm signup:** `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirm your email address</a>`
   - **Reset password:** `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a>`

   The shop also accepts Supabase's standard links, as long as the customer opens them in the browser where they signed up.

## 2. Put the app on Hostinger

1. Push this folder to a private GitHub repository. Hostinger can also take an upload of the folder as a .zip; leave out `node_modules` and `build`.
2. In hPanel, add a **Node.js web app** and connect the repository (or upload the archive). Hostinger detects SvelteKit. Check the settings:
   - **Application type:** `svelte-kit`
   - **Node version:** 22
   - **Build script:** `build`
   - **Output directory:** `build`
   - **Entry file:** `index.js` (leave it empty and Hostinger serves a static site instead, which will not work)
3. **Add the environment variables.** Enter every name from `.env.example` with your values:

   | Name | Value |
   |---|---|
   | `PUBLIC_SITE_URL` and `ORIGIN` | your address, `https://www.noevallen.com`, without a slash at the end |
   | `BODY_SIZE_LIMIT` | `12M` |
   | `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | from Supabase, step 1.3 |
   | `DATABASE_URL` | the session pooler string, step 1.3 |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | your mailbox, step 3 |
   | `CHECKOUT_REMINDERS_ENABLED` | `false` until the reminder migration and email delivery are tested; `true` enables manual and automatic reminders |
   | `PAYMENT_PROVIDER` and its keys | step 4; optional for bespoke payment links |
   | `WHATSAPP_NUMBER` | Your shop's WhatsApp number with country code, digits only (e.g. `31612345678`) |

   For consented IP collection and approximate country lookup, configure `ADDRESS_HEADER` and `XFF_DEPTH` for the verified trusted proxy chain. Hostinger's confirmed configuration is `ADDRESS_HEADER=x-forwarded-for` and `XFF_DEPTH=1`; reassess it if the hosting or proxy setup changes. Missing configuration makes country unknown rather than trusting an unverified header.

4. **Deploy, then connect your domain** to the web app in hPanel and make sure SSL is active.

## 3. Email

1. In hPanel → **Emails**, create a mailbox on your domain, for example `atelier@yourdomain.com`.
2. Use its outgoing server details in **both** places: the app's environment variables and Supabase's SMTP settings.
   - Hostinger Mail: host `smtp.hostinger.com`, port `465`, SSL (`SMTP_SECURE=true`); port 587 with TLS also works.
   - `MAIL_FROM` is the sender customers see, for example `NOE VALLEN <atelier@yourdomain.com>`.

Until SMTP is set, the shop logs email attempts instead of sending them. Messages are not queued for later delivery. The admin overview and atelier request page warn you about this; after configuring SMTP, resend any messages that need to reach customers.

## 4. Payments

Set `WHATSAPP_NUMBER` to accept shop orders via WhatsApp. Customers in Egypt receive InstaPay instructions; international customers receive bank transfer instructions. Orders are saved as pending; after you verify receipt, mark them paid in Admin → Orders. Configure `PAYMENT_PROVIDER` and its matching key only if you also want hosted payment links for bespoke orders. Shop checkout requires `WHATSAPP_NUMBER`.

- **Mollie** (iDEAL, cards, Bancontact and more).
  1. Copy the API key from Mollie's dashboard (**Developers → API keys**) into `MOLLIE_API_KEY`. Use the `test_` key first, then the `live_` key once Mollie has approved your account.
  2. Nothing else to set: the shop gives Mollie its webhook address with every payment.
- **Stripe.**
  1. Put the secret key in `STRIPE_SECRET_KEY`.
  2. In **Developers → Webhooks**, add the endpoint `https://www.noevallen.com/api/webhooks/stripe`, with the events `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
  3. Put its signing secret (`whsec_…`) in `STRIPE_WEBHOOK_SECRET`.

Test bespoke payment links with a test key before switching to live. Shop transfer payments are verified manually in WhatsApp and Admin → Orders. Refunds must be issued manually through the original payment method before marking the order refunded; partial refunds are not supported in the admin.

## 5. Your owner account

1. On your live site, open **Account → Create an account** and confirm your email address.
2. In Supabase → **SQL Editor**, run this with your address:

   ```sql
   update public.profiles set role = 'owner' where email = 'you@yourdomain.com';
   ```

3. Sign in again and open `/admin`. The owner can add team members under **Team**. A team member first creates a customer account, then you add their address.

## 6. Demo content (optional)

**Admin → Demo content → Import the demo.** It adds 29 products, collections, all the pages and menus, five journal stories and 150 photographs; it takes about a minute. Every demo item is marked, so **Remove the demo** takes it out again.

Tick "Also delete the pages and menus" only if you have not started editing them. The demo files are in the `demo/` folder; you can delete that folder once you no longer need the demo.

Without the demo, start with **Pages → New page**:

1. Make a page with the address `home` and the template "Sections, full width".
2. Add sections, then your collections, products and menus.

## 7. Before you open

1. **Settings → The shop:**
   - the name, shop email and address for email footers;
   - currency, social links and the announcement.
   - Visitors can choose a country or region and an available language in the footer. For supported Arabic-speaking countries, the footer also offers a direct English/Arabic switch without changing the country or currency. Listed countries use their currency when exchange rates are available; the International option uses English and USD. This selection does not change delivery availability.
2. **Settings → Delivery:** the countries you deliver to and the delivery methods with their prices. The defaults are examples marked "[Delivery time]".
3. **Settings → Atelier desk:**
   - where new bespoke requests and contact messages go;
   - the deposit percentage;
   - how long closed requests are kept.
4. **Pages.** Replace every part in [square brackets]:
   - Shipping, Returns, Privacy Policy, Terms and Conditions, FAQs;
   - the contact details;
   - the bespoke terms ("Before you commit").

   Have the legal texts checked for the countries you sell to.
5. **Settings → Products:** the size tables.
6. **Remove the demo**, add your own products and photographs, and test a real order with a small amount.
7. Before any production order, apply and verify all pending migrations in staging, run the stock-reservation SQL test there, and confirm a full checkout/cancellation/expiry flow. The SQL test rolls back its sample records.

## Day to day

- **Pages and shop layouts.** In an editable page, use Show/Hide to keep a section without displaying it, or add a new section immediately below another. The Custom block section combines text, images and buttons with a choice of layout and background. Save the page to publish. Under Pages → Shop page layouts, add sections around built-in shop content and show or hide the listed optional areas; the settings apply to all pages of that type. Essential shopping and account functions remain available. Add Arabic text in the section translation editor.
- **Page hierarchy.** After the page-hierarchy migration has been tested and applied, a page can have a parent page. Relationships cannot form cycles, and deleting a parent leaves its children without a parent. These relationships currently organise pages only: hiding a parent does not yet hide its children or products.
- **Menus.** Under Menus, show or hide an entire menu or individual links without deleting them, and add links directly below existing ones. Save each changed menu. Hiding a link hides its nested links too.
- **Overview.** Filter the reporting period, search across areas allowed to your role and use Needs attention for operational counts. Paid shop sales can be shown in their original currencies, filtered to one payment currency, or converted to an estimated combined total using the latest available exchange rates (not historical rates). Conversion rounds each original-currency subtotal and does not change order records. The sales chart and goals remain separated by original currency. Traffic source and visitor country are estimates, not complete traffic counts; older records without those fields are shown as unknown. Inactive bag rows show products, quantities and approximate countries, not customer identities.
- **Discounts.** The owner may create percentage codes from 1–99%, with optional expiry and maximum uses. New codes start inactive. Discounts apply to products, not shipping; pending orders reserve a use until cancelled or expired. No code is created automatically.
- **Country database.** The app reads `data/dbip-country-lite.mmdb.gz` locally from the app working directory; no IP address is sent to a geolocation provider. The bundled database is DB-IP Country Lite, December 2026, by [DB-IP](https://db-ip.com), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each month, download the current Country Lite MMDB gzip from `https://download.db-ip.com/free/dbip-country-lite-YYYY-MM.mmdb.gz`, replace that file, verify a known lookup, update this attribution date, and redeploy/restart. Keep the `data` directory alongside the application; without a readable database, countries are reported as unknown and an error is logged.
- **Orders → To send.** Paid orders waiting to be shipped. "Mark as shipped" emails the customer, with tracking if you add it.
- **Orders → Checkout reminders.** Only account holders who separately opt in under Account details are eligible. The app records the bag's last change for the browser used while signed in; after 24 hours it can send one reminder for that bag activity, with at least seven days between emails to the same account. Staff can send an eligible reminder individually; the running server also checks for eligible reminders every ten minutes. Submitted orders clear the account's tracked bags. The email links to the original browser's bag, customer support and an unsubscribe confirmation. A failed send is not retried automatically; check the email provider before a manual retry. A pending attempt with an unknown result must be investigated before retrying. Bag and attempt records expire after 30 days; opting out removes them immediately.
- Disabling checkout reminders stops tracking and sending, but existing consent can still be withdrawn, submitted orders and subsequent bag activity clear tracked bags, and the running server continues expiry cleanup. Unexpired inactive bags can become eligible again when reminders are re-enabled. Restart the app after changing its environment.
- **Finance.** The owner can review verified shop cash activity by date and currency and add, edit or void audited expenses. Enter product and variant costs for new orders to capture cost snapshots. Historical orders have no cost snapshots, so their profit cannot be calculated from this page. This is an operational view, not accounting or tax reporting.
- **Atelier desk.**
  1. Open a request to see everything the customer sent, including the private measurements and images.
  2. Set statuses, with or without an email to the customer, and add internal notes.
  3. Write a quotation, and use "Split" for a deposit and a final payment. Enter amounts without thousands separators. If sending fails, the quotation is saved but the proposal is not marked sent; fix SMTP and send it again.
  4. When the status is Approved, send a payment link for each payment. The customer pays on the provider's page, and the desk shows it as paid.
- **Photographs.** Upload once and use anywhere. Each photograph is stored in four sizes, so phones load small files.
- **Pages.** Every page is a list of sections (hero, product rail, editorial feature, FAQ and so on), edited in the admin.
- **Newsletter.** Download the confirmed addresses as CSV for your email tool. The file includes each reader's unsubscribe link.

## Good to know

- **Privacy.**
  - Measurements and reference images are only visible in the atelier desk and the customer's own account. They never appear in emails.
  - Closed requests are deleted with their images after the period you set (24 months by default).
  - Customers can delete their account under Account details.
  - Visitor counts, page/product views, broad source, approximate country, bag snapshots and checkout stages are collected only with current Analytics consent. Country is estimated locally from the IP address. Raw IP addresses are recorded only when Marketing consent is also enabled and are cleared after 365 days. Visitors can withdraw Analytics consent in Cookie settings to delete that browser's analytics, or withdraw Marketing consent to clear its IP addresses. Have the privacy policy, cookie disclosures, data retention and analytics settings legally reviewed for the countries you sell to.
- **Security.**
  - The browser never reads the database directly. Every table has Row Level Security switched on with no public access, and the shop's server reads the database through `DATABASE_URL`.
  - Cross-site form posts are refused.
  - Uploaded images are checked by their content, not their names.
- **Background work.** The running app checks unconfirmed payments every ten minutes, sends back-in-stock emails and, when explicitly enabled, sends opted-in checkout reminders. It cancels unpaid shop orders after three days and applies the retention period daily. Automatic reminders do not run while the app is stopped.

## Troubleshooting

- **WhatsApp checkout is not available.** Set `WHATSAPP_NUMBER` to the international WhatsApp number (digits only, with country code), then redeploy or restart the app.
- **Form posts fail with "Cross-site".** `ORIGIN` must be exactly the address in the browser, with `https://` and with or without `www` as you use it.
- **Bespoke requests with images fail.** Set `BODY_SIZE_LIMIT=12M`.
- **Confirmation emails do not arrive.** Check Supabase's SMTP settings, and that your address is in Supabase's Redirect URLs.
- **Database connection errors.** Use the **Session pooler** string, with the password filled in.
