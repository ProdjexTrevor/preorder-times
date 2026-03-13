# App Router Structure & Route Map

## App directory layout

```
app/
├── layout.tsx                    # Root layout (providers, fonts)
├── globals.css
├── (storefront)/
│   ├── layout.tsx                # Header, footer, cart provider
│   ├── page.tsx                   # Home
│   ├── collections/
│   │   ├── page.tsx               # All collections
│   │   └── [slug]/page.tsx        # Collection products
│   ├── products/
│   │   └── [slug]/page.tsx        # Product detail (preorder states)
│   ├── preorder/
│   │   └── [campaignSlug]/page.tsx  # Preorder landing
│   ├── cart/page.tsx
│   ├── checkout/page.tsx          # Preorder checkout (shipping → payment setup)
│   └── confirmation/page.tsx     # Post-checkout confirmation
├── (auth)/
│   ├── layout.tsx
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── forgot-password/page.tsx
├── (account)/
│   ├── layout.tsx                 # Account nav, auth guard
│   └── account/
│       ├── page.tsx               # Dashboard
│       ├── addresses/page.tsx
│       ├── preorders/page.tsx
│       ├── preorders/[id]/page.tsx
│       ├── orders/page.tsx
│       ├── orders/[id]/page.tsx
│       └── payment-methods/page.tsx
├── (admin)/
│   ├── layout.tsx                 # Admin nav, admin guard
│   └── admin/
│       ├── page.tsx               # Redirect to dashboard
│       ├── dashboard/page.tsx
│       ├── products/
│       │   ├── page.tsx
│       │   ├── new/page.tsx
│       │   └── [id]/edit/page.tsx
│       ├── collections/
│       │   ├── page.tsx
│       │   └── [id]/edit/page.tsx
│       ├── campaigns/
│       │   ├── page.tsx
│       │   ├── new/page.tsx
│       │   └── [id]/edit/page.tsx
│       ├── orders/page.tsx
│       ├── preorders/page.tsx
│       ├── payments/page.tsx      # Attempts, failed queue
│       ├── shipping/page.tsx
│       ├── customers/page.tsx
│       └── fulfillment/page.tsx
└── api/
    ├── auth/callback/route.ts     # Supabase auth callback
    ├── stripe/
    │   ├── webhooks/route.ts
    │   ├── create-setup-intent/route.ts
    │   └── create-customer/route.ts
    └── cron/
        ├── close-preorders/route.ts
        ├── process-charges/route.ts
        └── retry-failed/route.ts
```

## Key route groups

- **(storefront)**: Public + optionally logged-in; cart, products, preorder, checkout.
- **(auth)**: Login, register, forgot password; redirect to account or returnUrl.
- **(account)**: Protected; customer profile, addresses, preorders, orders, payment methods.
- **(admin)**: Admin-only; dashboard, CRUD, orders, preorders, payments, shipping, fulfillment.

## Lib / shared structure

```
lib/
├── supabase/
│   ├── client.ts                  # Browser client
│   ├── server.ts                  # Server client (cookies)
│   └── middleware.ts              # Auth helpers for middleware
├── stripe/
│   ├── client.ts                  # Stripe server-side instance
│   ├── setup-intent.ts
│   └── payment-intent.ts
├── validations/                   # Zod schemas
├── actions/                       # Server Actions (cart, checkout, account, admin)
├── repositories/                  # Data access (optional layer)
├── services/                      # Preorder, charge, shipping logic
└── utils.ts
```

## Components

```
components/
├── ui/                            # shadcn/ui
├── storefront/                    # ProductCard, CartDrawer, Countdown, etc.
├── checkout/                      # ShippingForm, PaymentForm
├── account/                       # OrderCard, PreorderCard, AddressForm
└── admin/                         # DataTable, CampaignForm, etc.
```
