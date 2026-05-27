# playground — DharmaOCR Playground

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4. Auth via Supabase. Pagamentos via Stripe.

## Rodar localmente

```bash
cd playground
npm install
npm run dev   # http://localhost:3001
```

Configurar `.env.local` antes de rodar:
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
STRIPE_PRICE_STARTER=...
STRIPE_PRICE_PRO=...
STRIPE_PRICE_BUSINESS=...
```

## Estrutura

```
src/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx                        # Redireciona para /dashboard
│   ├── (auth)/
│   │   ├── _components/
│   │   │   └── AppPreview.tsx          # Preview do app (lado direito do login/register)
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                  # Verifica auth + renderiza Sidebar + TopBar
│   │   ├── dashboard/page.tsx          # Home do usuário autenticado
│   │   ├── ocr/page.tsx                # Upload e teste de OCR
│   │   ├── api-keys/page.tsx           # Gestão de API keys do usuário
│   │   ├── billing/
│   │   │   ├── page.tsx                # Compra de créditos (pacotes Stripe)
│   │   │   ├── success/page.tsx        # Confirmação pós-pagamento
│   │   │   └── _components/
│   │   │       └── BuyButton.tsx
│   │   └── admin/                      # Acesso restrito a role = "admin"
│   │       ├── page.tsx
│   │       ├── api-keys/
│   │       │   ├── page.tsx            # Geração de API keys para clientes
│   │       │   └── _components/
│   │       │       └── GenerateKeyForm.tsx
│   │       └── users/
│   │           ├── page.tsx            # Listagem e convite de usuários
│   │           └── _components/
│   │               └── InviteUserForm.tsx
│   ├── api/
│   │   └── stripe/
│   │       └── webhook/route.ts        # Webhook Stripe → credita créditos no Supabase
│   ├── auth/
│   │   └── callback/route.ts           # Callback OAuth (magic link / social)
│   ├── admin/
│   │   └── actions.ts                  # Server actions: convidar usuário, gerar API key
│   └── billing/
│       └── actions.ts                  # Server actions: criar Checkout Session Stripe
├── components/
│   ├── Sidebar.tsx                     # Sidebar fixa (client component)
│   ├── TopBar.tsx                      # Barra superior (client component)
│   └── ui/                             # Componentes UI reutilizáveis
├── lib/
│   ├── stripe.ts                       # Cliente Stripe + definição dos CREDIT_PACKAGES
│   └── supabase/
│       ├── client.ts                   # createBrowserClient (uso em client components)
│       ├── server.ts                   # createServerClient (uso em server components)
│       └── admin.ts                    # supabaseAdmin com service_role (server only)
└── proxy.ts                            # Middleware: proteção de rotas auth/dashboard/admin
```

## Auth

- Supabase Auth com email + password
- Middleware (`proxy.ts`) protege todas as rotas exceto `/login` e `/register` — redireciona para `/login` se não autenticado
- Usuários autenticados que acessam `/login` ou `/register` são redirecionados para `/dashboard`
- Rotas `/admin/*` exigem `profiles.role = "admin"` — outros usuários são redirecionados para `/dashboard`
- `lib/supabase/client.ts` → usar em `"use client"` components
- `lib/supabase/server.ts` → usar em server components e layouts
- `lib/supabase/admin.ts` → usar apenas em server-side code que precisa de `service_role` (webhook, server actions admin)

## Pagamentos (Stripe)

- Três pacotes de créditos: Starter (500 créditos, R$49), Pro (2000, R$149), Business (10000, R$599)
- Fluxo: `billing/actions.ts` cria Checkout Session → usuário paga → webhook `api/stripe/webhook` credita no Supabase
- Definição dos pacotes em `lib/stripe.ts` (`CREDIT_PACKAGES`)

## Rotas

| Rota                | Acesso       | Descrição                         |
|---------------------|--------------|-----------------------------------|
| `/`                 | público      | Redireciona para `/dashboard`     |
| `/login`            | não-autenticado | Formulário de login            |
| `/register`         | não-autenticado | Formulário de cadastro         |
| `/dashboard`        | autenticado  | Visão geral / métricas            |
| `/ocr`              | autenticado  | Teste de OCR via upload           |
| `/api-keys`         | autenticado  | Gestão de API keys do usuário     |
| `/billing`          | autenticado  | Compra de créditos                |
| `/billing/success`  | autenticado  | Confirmação de pagamento          |
| `/admin`            | admin        | Painel administrativo             |
| `/admin/api-keys`   | admin        | Gerar API keys para clientes      |
| `/admin/users`      | admin        | Convidar e gerenciar usuários     |
| `/auth/callback`    | público      | Callback OAuth                    |

## CSS

CSS global em `globals.css` com variáveis CSS próprias (não depende de classes Tailwind para o design principal).
Tokens principais: `--dharma-orange`, `--off-black`, `--surface`, `--sidebar-width`.
