# NOE VALLEN

A luxury fashion shop with a bespoke dress service, built with **SvelteKit 2** (Svelte 5) and **Supabase** (Postgres, Auth, Storage), ready for Hostinger's Node.js web apps.

To put it online, follow **LAUNCH-GUIDE.md**.

## Run it on your computer

1. Make a Supabase project and run `supabase/migrations/20261221000000_noe_vallen.sql` in its SQL editor (or a local Supabase: `supabase init`, then `supabase start`, which runs that migration).
2. Copy `.env.example` to `.env` and fill it in. For local work use `PUBLIC_SITE_URL=http://localhost:5173` and `ORIGIN=http://localhost:5173`.
3. Install and start the app:

   ```sh
   npm install
   npm run dev
   ```

   The shop opens at http://localhost:5173.
4. Create an account, then make it the owner in the SQL editor:

   ```sql
   update public.profiles set role = 'owner' where email = 'you@example.com';
   ```

5. Open `/admin` → **Demo content** to fill the shop.

For production, run `npm run build`, then `node build`.

## How it fits together

| Part | Where |
|---|---|
| Database tables, access rules, storage buckets | `supabase/migrations/` |
| Server code (database, payments, email, images, bespoke desk) | `src/lib/server/` |
| Shop pages | `src/routes/(shop)/` |
| Admin | `src/routes/admin/` |
| Page sections (hero, product rail, FAQ …) and their settings | `src/lib/sections/` (`schema.js` lists them) |
| Shared components | `src/lib/components/` |
| Design system | `src/lib/styles.css`, `src/lib/app.css`; fonts in `static/fonts/` |
| Demo products, pages and photographs | `demo/` |

- **Database.** The server reaches it through `DATABASE_URL` with the `postgres` package. Every table has Row Level Security on and no policies, so the public Data API cannot read or change anything.
- **Accounts.** Supabase Auth, with the session in cookies (`@supabase/ssr`, in `src/hooks.server.js`). Roles live in `profiles.role`: `customer`, `staff` or `owner`.
- **Images.** Photographs are resized with `sharp` into WebP in four widths and stored in the public `media` bucket. Bespoke reference images go to the private `bespoke` bucket and are served only to the team.
- **Bag.** The bag is a cookie of variant ids and quantities. Prices and stock always come from the database.
- **Payments.** Payments go through Mollie or Stripe on their hosted pages (`src/lib/server/payments.js`). The webhook only receives an id or a signed event, and the payment is always fetched from the provider before an order is marked paid.
- **Email.** Email goes out through your SMTP mailbox with `nodemailer` (`src/lib/server/mail.js`). Without SMTP, emails are written to the log.

## Notes

- **SvelteKit version.** The shop stays on SvelteKit 2, because SvelteKit 3 (October 2026) changes much of its setup. `svelte.config.js` hides two deprecation notices from Svelte 5.6x that SvelteKit 2's own code triggers. The build prints one more notice, about `csrf.checkOrigin`. That option is switched off on purpose so that payment webhooks get through, and `hooks.server.js` does the same check itself.
- **Licences.** The fonts (Imbue and Hanken Grotesk) are under the SIL Open Font License; see `FONT-LICENSES.txt`.
