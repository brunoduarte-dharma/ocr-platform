# Code Conventions

## Naming Conventions

**Files:**
- Route pages: `page.tsx` (Next.js convention)
- Route layouts: `layout.tsx`
- Route handlers: `route.ts`
- Collocated components: `_components/ComponentName.tsx` (underscore prefix marks collocated)
- Shared components: `PascalCase.tsx` — `Sidebar.tsx`, `TopBar.tsx`
- Lib files: `camelCase.ts` — `client.ts`, `server.ts`, `admin.ts`

**Functions/Components:**
- React components: PascalCase — `DashboardLayout`, `LoginPage`, `GenerateKeyForm`
- Server actions: camelCase verbs — `generateApiKey`, `inviteUser`, `createCheckoutSession`
- Inline icon components: `IconName` pattern — `IconHome`, `IconKey`, `IconUsers`

**Variables:**
- camelCase throughout — `supabaseResponse`, `packageId`, `creditPackages`
- Constants: SCREAMING_SNAKE_CASE — `CREDIT_PACKAGES`, `NAV`

## Code Organization

**Import ordering (observed):**
1. Framework imports (`"next/..."`, `"react"`)
2. Internal lib (`"@/lib/..."`)
3. Internal components (`"@/components/..."`, relative `"../_components/..."`)

**File structure (Server Action files):**
1. `"use server"` directive
2. Imports
3. Private guard/helper function (e.g. `assertAdmin`, `getAuthUser`)
4. Exported action functions

**File structure (Client Component pages):**
1. `"use client"` directive
2. Imports
3. Default export component
4. Helper/sub-components at bottom (e.g. `GoogleIcon`)

## Type Safety

**Approach:** TypeScript strict mode implied by Next.js defaults. Interfaces used for data shapes (`CreditPackage`). Supabase types not generated — table shapes inferred from query selects. `!` non-null assertions used where env vars are required.

**Example from `lib/stripe.ts`:**
```ts
export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price: number;
  priceId: string;
  highlight?: boolean;
  badge?: string;
}
```

## Error Handling

**Pattern:** Minimal — throw on failure in server actions, display error string in UI via `useState`.

**Server actions:** `if (error) throw error` — errors bubble to Next.js error boundary or caught by client via try/catch.

**Client components:** `const [error, setError] = useState("")` → render `{error && <p className="auth-error">{error}</p>}`.

**Webhook:** Returns early with JSON error + HTTP status code — no throws.

## Comments/Documentation

**Style:** Minimal. Comments only appear for non-obvious reasons:
- "Desabilita body parsing do Next.js — Stripe precisa do raw body para validar assinatura" (`webhook/route.ts:51`)
- Inline price annotations in `lib/stripe.ts`: `// em centavos (BRL)`

No JSDoc, no TODO comments, no explanatory comments for obvious code.

## Language

All user-facing text and most code comments are in Portuguese (pt-BR). Variable/function names are English.
