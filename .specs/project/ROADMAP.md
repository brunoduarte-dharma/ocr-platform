# Roadmap

**Current Milestone:** M1 — Core Loop Funcional
**Status:** In Progress

---

## M1 — Core Loop Funcional

**Goal:** Prospect chega da landing page, cria conta, recebe $5 de trial, testa o OCR e consegue comprar mais créditos. Funil básico completo.
**Target:** Primeiro prospect externo consegue usar sem intervenção do time.

### Features

**Auth & Cadastro Público** — PARTIAL
- Login email+password e Google OAuth ✅
- Auto-cadastro público (prospect cria conta sem invite) ← precisa revisar /register
- $5,00 de crédito automático no cadastro ← não implementado
- Callback OAuth ✅
- Middleware de proteção de rotas ✅

**Shell do Dashboard** — COMPLETE
- Sidebar com navegação ✅
- TopBar ✅
- Layout por nível de acesso ✅

**Testar OCR** — IN PROGRESS (stub)
- Upload de documento (PDF, PNG, JPG até 10MB)
- Preview de custo antes de processar
- Chamada à API DharmaOCR (mock até API disponível)
- Resultado em JSON com syntax highlight
- Débito de crédito por extração

**Billing — Saldo Financeiro** — PLANNED (pré-requisito para Testar OCR completo)
- Migração de créditos inteiros → saldo USD decimal
- Página de Créditos: saldo atual + histórico de uso
- Recarga via Stripe (top-up, não pacotes fixos)
- Trial de $5,00 automático no cadastro

**API Keys Self-Service** — PARTIAL
- Usuário visualiza suas API keys ← verificar implementação atual
- Usuário gera suas próprias API keys ← atualmente só admin gera
- Usuário revoga suas próprias API keys

**Admin** — PARTIAL
- Listagem de usuários ✅
- Convite de usuários ✅
- Geração de API keys para prospects ✅
- Revogação de API keys ✅
- Visualização de uso geral ← não implementado

---

## M2 — Comparar OCR

**Goal:** Usuário consegue comparar DharmaOCR com concorrentes no mesmo documento, vendo diferença de qualidade side-by-side.
**Target:** Ferramenta de demonstração para o time comercial.

### Features

**Comparar OCR** — PLANNED
- Upload de documento único
- Processamento paralelo: DharmaOCR + concorrentes (Textract, Document AI — a definir)
- Resultado side-by-side: campos extraídos por cada modelo
- Indicadores de qualidade (confiança, campos encontrados vs esperados)
- Débito de créditos por cada modelo rodado
- Schema de output opcional (modo avançado)

**Schema Avançado no Testar OCR** — PLANNED
- Toggle modo avançado
- Campo de schema JSON
- +USD 6,00 no custo quando ativo

---

## M3 — Retenção e Polimento

**Goal:** Experiência sem atritos para uso recorrente. Reduzir abandono.

### Features

**Histórico de Extrações** — PLANNED
- Lista de documentos processados com resultado
- Re-visualizar extração anterior

**Dashboard Home — Métricas** — PLANNED
- Saldo em destaque
- Uso recente (extrações, custo)
- Links rápidos

**Onboarding Guiado** — PLANNED
- Tour no primeiro acesso
- Checklist "primeiros passos"

**Error States e Empty States** — PLANNED
- Páginas de erro (error.tsx)
- Empty states consistentes

---

## Future Considerations

- Modo demo com documentos pré-carregados (para demos comerciais ao vivo)
- Feedback de qualidade por extração (thumbs up/down)
- Settings do usuário (senha, nome)
- Exportação de resultados (JSON/CSV)
- Rate limiting por usuário
