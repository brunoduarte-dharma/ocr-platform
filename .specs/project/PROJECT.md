# DharmaOCR Playground

**Vision:** Aplicação autenticada onde prospects e clientes testam o DharmaOCR — extraindo dados de documentos, comparando com concorrentes, e integrando via API — convertendo curiosidade em uso recorrente e contrato.
**For:** Prospects que chegam da landing page; devs/integradores que avaliam a API; usuários de negócio que processam documentos; clientes enterprise com acesso gerenciado pelo time comercial.
**Solves:** Elimina a barreira de adoção — o prospect vê valor antes de qualquer conversa comercial, experimenta sozinho, e quando decide contratar já sabe o que está comprando.

## Funil de Aquisição

```
Landing page (dharma-ai.com)
  → CTA "Testar nossos modelos"
    → Playground /login (pode criar conta)
      → $5,00 de crédito automático no cadastro
        → Testa OCR / Compara com concorrentes / Gera API key
          → Compra mais créditos → cliente recorrente
```

## Goals

- **Conversão:** Prospect cria conta, usa os $5 de trial, compra créditos. Métrica: taxa de conversão cadastro → primeira compra.
- **Demonstração técnica:** Dev consegue avaliar qualidade e integrar via API sem falar com ninguém. Métrica: geração de API key por usuário cadastrado.
- **Comparação competitiva:** Usuário compara DharmaOCR vs concorrentes no mesmo documento e vê a diferença. Métrica: sessões na página "Comparar OCR".
- **Retenção:** Usuário continua usando o playground como ferramenta recorrente. Métrica: sessões recorrentes/mês.

## Tech Stack

**Core:**
- Framework: Next.js 16.2.6 (App Router)
- Language: TypeScript 5
- Database/Auth: Supabase (PostgreSQL + Auth)

**Key dependencies:** React 19, Stripe v22, @supabase/ssr v0.10, Tailwind CSS v4

**Infra:** Vercel (deploy), Supabase (banco + auth), Stripe (pagamentos)

## Páginas do Produto

| Página | Descrição |
|--------|-----------|
| **Testar OCR** | Upload de documento → resultado DharmaOCR em JSON → débito de créditos |
| **Comparar OCR** | Upload de documento → roda DharmaOCR + concorrentes (ex: Textract, Document AI) → resultado side-by-side → débito de créditos |
| **API Keys** | Usuário gera e gerencia suas próprias API keys para testar via API |
| **Créditos** | Saldo atual, histórico de uso, compra de mais créditos via Stripe |
| **Admin** | Visualização de uso geral, criação de usuários, geração de API keys para prospects |

## Modelo de Créditos

- Saldo em **USD decimal** (não créditos inteiros)
- **$5,00 automático** no cadastro (trial)
- Débito por operação: USD 0,0015/página + USD 0,30 rasterização (PDF) + USD 6,00 schema personalizado
- Recarga via Stripe (top-up flexível, como todas as ferramentas de IA do mercado)

## Scope

**v1 inclui:**
- Auth com auto-cadastro público (prospect chega da landing page e cria conta)
- Trial de $5,00 automático no cadastro
- Testar OCR (upload → resultado JSON → débito)
- Comparar OCR (DharmaOCR vs concorrentes a definir)
- API Keys self-service (usuário gera as próprias)
- Créditos: saldo, histórico, recarga via Stripe
- Admin: usuários, API keys para prospects

**Explicitamente fora de escopo:**
- Multitenancy / workspaces
- Analytics avançado / relatórios de exportação
- Webhooks de saída / integração com ERP/CRM
- Rate limiting avançado por usuário

## Constraints

- Time: 1-2 devs — manter arquitetura simples
- API de OCR (endpoint externo) em desenvolvimento — implementar com mock até disponível
- Concorrentes para "Comparar OCR" a definir (Textract, Document AI, etc.)
