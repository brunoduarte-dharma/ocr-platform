# External Integrations

## Authentication & Database

**Service:** Supabase
**Purpose:** PostgreSQL database + Auth (email/password + Google OAuth) + storage
**Implementation:** `src/lib/supabase/` — three clients for different contexts
**Configuration:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
**Authentication:** Anon key for user-scoped operations; `service_role` key for admin/server operations

### Supabase Client Tiers

| Client | File | Key | Usage |
|--------|------|-----|-------|
| Browser client | `lib/supabase/client.ts` | anon | `"use client"` components (auth state, sign in/out) |
| Server client | `lib/supabase/server.ts` | anon | Server Components, Layouts, Server Actions (user-scoped) |
| Admin client | `lib/supabase/admin.ts` | service_role | Webhook, admin server actions (bypasses RLS) |

### Supabase Tables Used (inferred from queries)

| Table | Purpose | Access |
|-------|---------|--------|
| `profiles` | User profile with `role` field | anon (user-scoped) + admin |
| `api_keys` | Hashed API keys with `prefix`, `revoked_at`, `last_used_at` | admin only |
| `credits` | Credit balance per user (`balance` column) | admin client |
| `credit_transactions` | Transaction history (`type`, `amount`, `description`, `stripe_checkout_session_id`) | admin client |

### Supabase RPC Functions Used

| Function | Called from | Purpose |
|----------|-------------|---------|
| `add_credits(p_user_id, p_amount, p_session_id, p_description)` | `api/stripe/webhook/route.ts` | Atomic credit balance update + transaction record |

## Payments

**Service:** Stripe
**Purpose:** Credit purchase via one-time Checkout Sessions
**Implementation:** `src/lib/stripe.ts` (client), `src/app/billing/actions.ts` (session creation), `src/app/api/stripe/webhook/route.ts` (fulfillment)
**Configuration:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_BUSINESS`
**Authentication:** Secret key server-side only; webhook signature validation via `stripe.webhooks.constructEvent()`
**API version:** `2025-04-30.basil`

### Credit Packages

| ID | Name | Credits | Price (BRL) | Env var |
|----|------|---------|-------------|---------|
| starter | Starter | 500 | R$49 | `STRIPE_PRICE_STARTER` |
| pro | Pro | 2.000 | R$149 | `STRIPE_PRICE_PRO` |
| business | Business | 10.000 | R$599 | `STRIPE_PRICE_BUSINESS` |

## Webhooks

### Stripe → `/api/stripe/webhook`

**Purpose:** Credit fulfillment after successful payment
**Location:** `src/app/api/stripe/webhook/route.ts`
**Events handled:** `checkout.session.completed` (only when `payment_status === "paid"`)
**Metadata expected:** `user_id`, `credits`, `package_id`
**Side effect:** Calls `supabaseAdmin.rpc("add_credits")` to credit user balance

## OAuth

### Google OAuth via Supabase

**Purpose:** Social login option on login/register pages
**Location:** `src/app/(auth)/login/page.tsx` — `supabase.auth.signInWithOAuth({ provider: "google" })`
**Callback:** `src/app/auth/callback/route.ts`
**Configuration:** Configured in Supabase dashboard (no additional env vars needed client-side)

## Environment Variables Summary

| Variable | Required | Used in |
|----------|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | All Supabase clients |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Browser + server clients |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Admin client only |
| `STRIPE_SECRET_KEY` | Yes | `lib/stripe.ts` |
| `STRIPE_WEBHOOK_SECRET` | Yes | Webhook route |
| `STRIPE_PRICE_STARTER` | Yes | `lib/stripe.ts` |
| `STRIPE_PRICE_PRO` | Yes | `lib/stripe.ts` |
| `STRIPE_PRICE_BUSINESS` | Yes | `lib/stripe.ts` |
| `NEXT_PUBLIC_APP_URL` | No | Billing actions (defaults to `http://localhost:3001`) |
