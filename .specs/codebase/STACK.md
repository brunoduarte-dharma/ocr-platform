# Tech Stack

**Analyzed:** 2026-05-20

## Core

- Framework: Next.js 16.2.6 (App Router)
- Language: TypeScript 5
- Runtime: Node.js
- Package manager: npm

## Frontend

- UI Framework: React 19.2.4
- Styling: Tailwind CSS v4 + custom CSS variables (globals.css is primary styling layer — Tailwind utility classes are secondary)
- State Management: Local React state (`useState`) — no global state library
- Form Handling: Controlled inputs with `useState`, no form library

## Backend

- API Style: Next.js Server Actions + Route Handlers (App Router)
- Database: Supabase (PostgreSQL) via `@supabase/supabase-js` v2 + `@supabase/ssr` v0.10
- Authentication: Supabase Auth (email+password, Google OAuth)

## Testing

- Unit: None configured
- Integration: None configured
- E2E: None configured

## External Services

- Auth/Database: Supabase (PostgreSQL + Auth)
- Payments: Stripe v22 (Checkout Sessions, webhooks)

## Development Tools

- Linter: ESLint 9 with `eslint-config-next`
- Type checker: TypeScript (via `tsc`)
- Build: `next build`
- Dev server: `next dev` on port 3001
