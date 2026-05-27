# Architecture

**Pattern:** Next.js App Router monolith — server-first with client islands

## High-Level Structure

```
Browser → Next.js App Router
           ├── Middleware (proxy.ts) — auth guard + role check
           ├── Server Components (layouts, pages) — data fetching
           ├── Client Components ("use client") — interactivity
           ├── Server Actions ("use server") — mutations
           └── Route Handlers (API routes) — webhook endpoints
```

## Identified Patterns

### Route Groups as Access Tiers

**Location:** `src/app/(auth)/`, `src/app/(dashboard)/`, `src/app/(dashboard)/admin/`
**Purpose:** Group routes by access level; the group layout enforces auth/role checks
**Implementation:** `(dashboard)/layout.tsx` fetches user + profile, passes `isAdmin` to Sidebar. Admin sub-routes get an additional `assertAdmin()` guard in their Server Actions.
**Example:** `src/app/(dashboard)/layout.tsx`

### Server Actions for Mutations

**Location:** `src/app/admin/actions.ts`, `src/app/billing/actions.ts`
**Purpose:** All write operations are Server Actions — no separate API layer needed
**Implementation:** Each action file has a guard function (`assertAdmin`, `getAuthUser`) called at the top of every exported action. Actions call Supabase directly via `supabaseAdmin` or `createClient()`.
**Example:** `src/app/admin/actions.ts:7` — `assertAdmin()`

### Three Supabase Client Tiers

**Location:** `src/lib/supabase/`
**Purpose:** Separate client construction for different execution contexts
**Implementation:**
- `client.ts` — `createBrowserClient` for `"use client"` components
- `server.ts` — `createServerClient` with cookie handling for Server Components/Actions
- `admin.ts` — `supabaseAdmin` with `service_role` for privileged operations (webhook, admin actions)

### CSS-Variable-First Styling

**Location:** `src/app/globals.css`
**Purpose:** All visual tokens defined as CSS custom properties; components use semantic class names (BEM-ish), not Tailwind utilities
**Implementation:** `@import "tailwindcss"` at top, then `:root` tokens, then utility classes. Component CSS is co-located in globals.css by section (auth, sidebar, admin, billing, etc.).

## Data Flow

### Authentication Flow

```
User → /login page (client component)
  → supabase.auth.signInWithPassword()
  → Supabase sets session cookie
  → router.push("/dashboard")
  → proxy.ts middleware validates session on every request
  → (dashboard)/layout.tsx double-checks via server-side getUser()
```

### Payment Flow

```
User → /billing page (server component, loads balance + transactions)
  → BuyButton → createCheckoutSession() server action
  → Stripe Checkout Session created
  → redirect to Stripe hosted page
  → Payment complete → Stripe webhook → /api/stripe/webhook/route.ts
  → stripe.webhooks.constructEvent() validates signature
  → supabaseAdmin.rpc("add_credits") credits user balance
  → User redirected to /billing/success
```

### API Key Flow (Admin)

```
Admin → /admin/api-keys (server component, lists keys)
  → GenerateKeyForm → generateApiKey() server action
  → randomBytes(24) generates raw key (dk_live_...)
  → SHA-256 hash stored in api_keys table (key_hash + prefix)
  → Raw key shown once to admin (never stored)
```

## Code Organization

**Approach:** Feature-based within route groups; shared logic in `lib/`, shared UI in `components/`

**Structure:**
```
src/
├── app/          — routes (collocated page + _components)
├── components/   — shared UI (Sidebar, TopBar)
└── lib/          — pure utilities (supabase clients, stripe client)
```

**Module boundaries:**
- `lib/` has no dependencies on `app/` or `components/`
- `components/` can import from `lib/` but not from `app/`
- Admin server actions live in `app/admin/actions.ts` (not in `(dashboard)/admin/`)
- Billing server actions live in `app/billing/actions.ts` (not in `(dashboard)/billing/`)
