# Preorder Ecommerce Platform

Production-ready preorder store: customers save a payment method at checkout and are charged only after the preorder window closes. Built with Next.js (App Router), Supabase, and Stripe.

## Architecture

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (Postgres, Auth, Storage)
- **Payments**: Stripe SetupIntents (save card at checkout), PaymentIntents (charge later, off-session)
- **Hosting**: Vercel (POC uses manual admin actions; optional cron in `vercel.json` for automation)

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/ROUTES_AND_STRUCTURE.md](docs/ROUTES_AND_STRUCTURE.md) for full design.

## Local setup

### 1. Dependencies

```bash
npm install
```

### 2. Environment

Copy `.env.example` to `.env.local` and set:

- **Supabase**: Create a project at [supabase.com](https://supabase.com). In Settings → API: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Stripe**: Create an account and get keys from Dashboard → Developers. Use test keys for local dev. For webhooks, run `stripe listen --forward-to localhost:3000/api/stripe/webhooks` and set `STRIPE_WEBHOOK_SECRET` to the printed secret.
- **Optional**: `CRON_SECRET` only needed if you re-enable cron in `vercel.json` for automatic close/charge.

**Cron on Vercel Hobby:** The Hobby plan allows **at most one run per day per cron job**. Expressions like `*/15 * * * *` (every 15 minutes) require the Pro plan. If you re-enable cron on Hobby, use a **daily** schedule only, e.g. `0 14 * * *` (once at 14:00 UTC). See the [Cron (optional)](#cron-optional) section below.

### 3. Database

In Supabase SQL Editor, run the migration:

```bash
# Or use Supabase CLI: supabase db push
```

Run the SQL in `supabase/migrations/20250313000001_initial_schema.sql` (copy-paste or link your project and run migrations).

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Admin access

Insert your user into `admin_roles` so you can access `/admin`:

```sql
INSERT INTO admin_roles (user_id, role) VALUES ('your-auth-user-uuid', 'admin');
```

(Get your user UUID from Supabase Auth → Users after signing up.)

## Deployment (Vercel)

1. Push to GitHub and import the repo in Vercel.
2. Add all env vars from `.env.example` (use production Supabase and Stripe keys).
3. In Stripe Dashboard, add a webhook endpoint: `https://your-domain.com/api/stripe/webhooks` for `payment_intent.succeeded`, `payment_intent.payment_failed`.
4. **Manual POC:** No cron runs by default. In Admin → Campaigns, click **Close campaign**; then Admin → Payments → **Process charges**. To automate later, add cron entries to `vercel.json` and set `CRON_SECRET`. POC uses manual actions only.’s request (Vercel does this automatically for built-in cron).

## Supabase setup

1. New project → run migration SQL.
2. Auth → URL Configuration: set Site URL and Redirect URLs (e.g. `http://localhost:3000`, `https://your-domain.com`, `https://your-domain.com/api/auth/callback`).
3. Storage: create a bucket for product images if needed; add RLS policies as required.

## Stripe preorder flow

- **Checkout**: Create SetupIntent (no charge), collect card with Stripe Elements, store `payment_method` and create preorder with status `payment_method_saved` → `awaiting_preorder_close`.
- **After close**: Admin **Close campaign** (or cron) sets campaign to `closed` and preorders to `payment_pending_attempt`. Admin **Process charges** (or cron) creates PaymentIntents (off-session) and confirms. Webhooks update status; on success we create `orders`.
- **Retries**: Failed charges move to `retry_scheduled`; admin **Retry failed** (or cron) moves them back to pending (up to 3 retries over 7 days).

## Cron (optional)

Cron is **off** for the POC (`vercel.json` has `"crons": []`). To automate close/charge later:

- **Vercel Hobby:** Only **one run per day per job** is allowed. Use daily schedules, e.g.:
  - `0 14 * * *` — run once at 14:00 UTC
  - `0 0 * * *` — run once at midnight UTC
- **Vercel Pro:** You can use more frequent schedules (e.g. `*/15 * * * *` for every 15 minutes).

Example `vercel.json` for **Hobby** (one daily run each):

```json
{
  "crons": [
    { "path": "/api/cron/close-preorders", "schedule": "0 14 * * *" },
    { "path": "/api/cron/process-charges", "schedule": "0 14 * * *" },
    { "path": "/api/cron/retry-failed", "schedule": "0 15 * * *" }
  ]
}
```

Set `CRON_SECRET` in Vercel env; Vercel sends it when invoking cron routes.

## Scripts

- `npm run dev` — local dev
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run test` — unit tests (add Vitest tests as needed)

## Seed data

After running the initial migration, run the seed in Supabase SQL Editor (or `psql`):

```bash
# In Supabase SQL Editor, paste and run:
# supabase/seed.sql
```

## License

Private / your choice.
