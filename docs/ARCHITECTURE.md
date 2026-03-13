# Preorder Ecommerce Platform — Architecture

## A. Final Architecture Recommendation

### Why Vercel + Supabase

- **Vercel**: Optimal for Next.js (App Router, Server Components, Server Actions). Edge and serverless fit cron-triggered route handlers for charge processing. Zero-config deployment, env per environment, preview deployments.
- **Supabase**: Single backend for Postgres, Auth, Storage, Realtime. Row Level Security (RLS) enforces tenant/customer isolation. No need for a separate BaaS; migrations and SQL give full control over preorder/order/payment state.
- **Own database + business logic**: Preorder windows, charge timing, retries, and fulfillment are fully in our schema and code—no dependency on Shopify or another platform’s preorder model.

### Why Stripe SetupIntents / Setup Mode for Preorder

- **Requirement**: Save card at checkout, charge only after preorder closes. No immediate charge; no long-lived auth holds.
- **SetupIntent / Checkout setup mode**: Designed for “save payment method for later.” Creates a PaymentMethod, attaches to Customer, returns `pm_xxx` for storage. No PaymentIntent at checkout = no charge.
- **Charge later**: When the preorder window closes, we create **PaymentIntents** (off-session) using the stored `payment_method` and charge. Stripe handles SCA/3DS when we create the PaymentIntent; for off-session we use `off_session: true` and handle `requires_action` (e.g. redirect to re-auth) and failures with retries and “update payment method” flows.

---

## B. Database Schema Overview

See `supabase/migrations/` for full SQL. Summary:

| Area | Tables |
|------|--------|
| Identity | `profiles`, `addresses`, `admin_roles` |
| Catalog | `collections`, `products`, `product_variants`, `product_images` |
| Preorder | `preorder_campaigns`, `preorder_campaign_products` |
| Cart | `carts`, `cart_items` |
| Preorders | `preorders`, `preorder_items` |
| Orders (post-charge) | `orders`, `order_items` |
| Payments | `payment_methods`, `payment_attempts` |
| Fulfillment | `shipments`, `shipment_items`, `shipping_zones`, `shipping_rates` |
| Audit | `audit_logs` |

Status enums and timestamps on all core entities; soft-delete where useful; indexes and FKs in migrations.

---

## C. App / Router Structure

```
app/
├── (storefront)/
│   ├── page.tsx                 # Home
│   ├── layout.tsx
│   ├── collections/
│   ├── products/[slug]/
│   ├── preorder/[campaignSlug]/
│   ├── cart/
│   ├── checkout/
│   └── ...
├── (auth)/
│   ├── login/
│   ├── register/
│   ├── forgot-password/
│   └── ...
├── (account)/
│   ├── account/
│   │   ├── page.tsx
│   │   ├── addresses/
│   │   ├── preorders/
│   │   ├── orders/
│   │   └── ...
│   └── layout.tsx
├── (admin)/
│   ├── admin/
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── campaigns/
│   │   ├── orders/
│   │   ├── preorders/
│   │   ├── payments/
│   │   ├── shipping/
│   │   └── customers/
│   └── layout.tsx
├── api/
│   ├── auth/[...nextauth] or callback for Supabase
│   ├── stripe/
│   │   ├── webhooks/route.ts
│   │   ├── create-setup-intent/route.ts
│   │   └── ...
│   ├── cron/
│   │   ├── close-preorders/route.ts
│   │   ├── process-charges/route.ts
│   │   └── retry-failed/route.ts
│   └── ...
├── layout.tsx
└── globals.css
```

---

## D. Stripe Preorder Flow (Save Now, Charge Later)

### Checkout (no charge)

1. Customer adds preorder items to cart; proceeds to checkout.
2. Collect shipping/billing in our UI; create/update Supabase `addresses` and cart.
3. **Stripe**:
   - If no `stripe_customer_id` on profile: create Stripe Customer (email, name).
   - Create **SetupIntent** (or redirect to Stripe Checkout in setup mode) with `customer`, `payment_method_types: ['card']`, `usage: 'off_session'`.
4. Frontend: Stripe Elements (or Checkout) collects card; confirm SetupIntent.
5. Backend receives `payment_method` (e.g. `pm_xxx`); store in `payment_methods` (user_id, stripe_pm_id, stripe_customer_id). Create `preorders` + `preorder_items` with status `payment_method_saved` / `awaiting_preorder_close`. Clear cart.
6. Show confirmation: “No charge yet; we’ll charge when the preorder closes.”

### After preorder closes (charge later)

1. **Cron** (e.g. Vercel Cron hitting secured route): “close preorders” job marks campaigns as `closed` and preorders as `payment_pending_attempt`.
2. **Charge processor** cron: for each eligible preorder, create **PaymentIntent** with:
   - `customer`, `payment_method` (stored),
   - `amount` (from preorder total),
   - `off_session: true`,
   - `confirm: true`.
3. On success: update preorder → `payment_succeeded`, create `orders` + `order_items`, create `payment_attempts` (success). Trigger fulfillment flow.
4. On failure (e.g. decline, requires_action): update preorder to `payment_failed` or `retry_scheduled`; log in `payment_attempts`; retry logic (e.g. 3 retries over 7 days).
5. **Stripe webhooks**: handle `payment_intent.succeeded`, `payment_intent.payment_failed` for idempotent status updates and reconciliation.

### Customer “update payment” flow

- When payment fails or requires authentication: account page shows “Update payment method” for that preorder; new SetupIntent; attach new PaymentMethod and retry PaymentIntent (or retry job picks it up).

---

## E. Background Job Strategy

- **Vercel Cron** (or external cron) calls secured API routes with a shared secret:
  - `GET/POST /api/cron/close-preorders` — close campaigns past `ends_at`, transition preorders.
  - `GET/POST /api/cron/process-charges` — create PaymentIntents and attempt charges for preorders in `payment_pending_attempt`.
  - `GET/POST /api/cron/retry-failed` — retry preorders in `retry_scheduled` within 7-day window (up to 3 attempts).
- Optional: Supabase `pg_cron` or Edge Functions for jobs that must run inside Supabase; for charge processing we keep logic in Next.js for Stripe SDK and easier auditing.

---

## Security

- **RLS**: All Supabase tables scoped by `auth.uid()` for customer data; admin tables gated by `admin_roles`.
- **Cron routes**: Verify `CRON_SECRET` header.
- **Stripe**: Webhook signature verification; no card data in our DB, only Stripe IDs.
- **Env**: All secrets in env vars; `.env.example` documented.
