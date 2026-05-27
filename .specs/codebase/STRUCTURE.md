# Project Structure

**Root:** `C:\Users\bruno\Github\dharma-website\playground`

## Directory Tree

```
playground/
├── src/
│   ├── app/
│   │   ├── globals.css              # All CSS — tokens, layouts, component styles
│   │   ├── layout.tsx               # Root layout (html/body)
│   │   ├── page.tsx                 # Redirects to /dashboard
│   │   ├── favicon.ico
│   │   ├── (auth)/                  # Public auth routes
│   │   │   ├── _components/
│   │   │   │   └── AppPreview.tsx
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/             # Authenticated routes
│   │   │   ├── layout.tsx           # Auth check + Sidebar + TopBar shell
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── ocr/page.tsx
│   │   │   ├── api-keys/page.tsx
│   │   │   ├── billing/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── success/page.tsx
│   │   │   │   └── _components/BuyButton.tsx
│   │   │   └── admin/               # Admin-only routes
│   │   │       ├── page.tsx
│   │   │       ├── api-keys/
│   │   │       │   ├── page.tsx
│   │   │       │   └── _components/GenerateKeyForm.tsx
│   │   │       └── users/
│   │   │           ├── page.tsx
│   │   │           └── _components/InviteUserForm.tsx
│   │   ├── api/
│   │   │   └── stripe/webhook/route.ts
│   │   ├── auth/
│   │   │   └── callback/route.ts    # OAuth callback handler
│   │   ├── admin/
│   │   │   └── actions.ts           # Admin server actions
│   │   └── billing/
│   │       └── actions.ts           # Billing server actions
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   └── TopBar.tsx
│   ├── lib/
│   │   ├── stripe.ts
│   │   └── supabase/
│   │       ├── client.ts
│   │       ├── server.ts
│   │       └── admin.ts
│   └── proxy.ts                     # Next.js middleware (auth guard)
├── package.json
└── .env.local                       # (gitignored) env vars
```

## Module Organization

### Auth Routes — `src/app/(auth)/`

**Purpose:** Unauthenticated entry points (login, register)
**Key files:** `login/page.tsx`, `register/page.tsx`, `_components/AppPreview.tsx`

### Dashboard Routes — `src/app/(dashboard)/`

**Purpose:** All authenticated user-facing pages; layout enforces auth
**Key files:** `layout.tsx` (shell), `dashboard/page.tsx`, `ocr/page.tsx`, `api-keys/page.tsx`, `billing/page.tsx`

### Admin Routes — `src/app/(dashboard)/admin/`

**Purpose:** Admin-only management pages (users, API keys)
**Key files:** `users/page.tsx`, `api-keys/page.tsx`, their `_components/`

### Server Actions — `src/app/admin/actions.ts`, `src/app/billing/actions.ts`

**Purpose:** All mutations; note these are NOT inside the route group folders — they're outside `(dashboard)/` to avoid naming conflicts
**Key files:** `admin/actions.ts` (user/key management), `billing/actions.ts` (Stripe checkout, credit balance)

### API Routes — `src/app/api/`

**Purpose:** Webhook endpoint only (Stripe)
**Key files:** `stripe/webhook/route.ts`

### Shared Components — `src/components/`

**Purpose:** Layout shell components used by dashboard layout
**Key files:** `Sidebar.tsx` (client, handles nav + sign out), `TopBar.tsx` (client, sticky header)

### Library — `src/lib/`

**Purpose:** Pure utilities with no route dependencies
**Key files:** `supabase/client.ts`, `supabase/server.ts`, `supabase/admin.ts`, `stripe.ts`

## Where Things Live

**Authentication:**
- UI: `src/app/(auth)/login/page.tsx`, `register/page.tsx`
- Logic: Supabase Auth SDK calls inline in client components
- Guard: `src/proxy.ts` (middleware), `src/app/(dashboard)/layout.tsx` (server-side double-check)
- OAuth callback: `src/app/auth/callback/route.ts`

**Payments:**
- UI: `src/app/(dashboard)/billing/page.tsx`, `_components/BuyButton.tsx`
- Logic: `src/app/billing/actions.ts` (checkout session creation)
- Webhook: `src/app/api/stripe/webhook/route.ts`
- Config: `src/lib/stripe.ts` (client + CREDIT_PACKAGES)

**API Key Management:**
- UI: `src/app/(dashboard)/api-keys/page.tsx` (user view), `src/app/(dashboard)/admin/api-keys/` (admin view)
- Logic: `src/app/admin/actions.ts` (generateApiKey, revokeApiKey, listApiKeys)

**CSS/Design Tokens:**
- Single file: `src/app/globals.css`
