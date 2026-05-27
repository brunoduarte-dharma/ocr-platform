# OCR Tasks

**Design:** `.specs/features/ocr/design.md`
**Status:** Complete — todos os commits feitos, `npm test` e `npx tsc --noEmit` passando

---

## Execution Plan

```
Phase 1 — Foundation
  T1 (lib/ocr.ts)

Phase 2 — Server + UI independentes [paralelo]
  T1 → T2 [P]  (actions.ts)
  T1 → T3 [P]  (JsonViewer + CSS)
  T1 → T4 [P]  (CostPreviewModal)

Phase 3 — OcrResult [depende de T3]
  T3 → T5      (OcrResult)

Phase 4 — Orquestrador [depende de T2, T4, T5]
  T2 ──┐
  T4 ──┼──→ T6 (OcrUploader)
  T5 ──┘

Phase 5 — Integração final
  T6 → T7      (ocr/page.tsx)
```

---

## Task Breakdown

### T1: Criar `lib/ocr.ts` — tipos, calculateCost e cliente real da API

**What:** Criar o módulo OCR com tipos `OcrRequest`/`OcrResponse` (contrato real da API v2), função pura `calculateCost`, e `extractDocument()` implementado com os dois fluxos reais (sync para PNG/JPEG, async+polling para PDF). Configurar Vitest com testes unitários para `calculateCost`.
**Where:** `src/lib/ocr.ts` + `src/lib/ocr.test.ts` + `package.json` (adicionar Vitest)
**Depends on:** None
**Reuses:** Padrão de `lib/stripe.ts` (módulo lib com cliente HTTP, sem imports de framework)
**Requirements:** OCR-02, OCR-03, OCR-07, OCR-10

**Fluxo sync (PNG/JPEG):**
```
Buffer → base64 data URI → POST /v2/ocrs/ → OCRResponseDTO → OcrResponse
```

**Fluxo async (PDF):**
```
POST /v2/ocr-requests/ → { upload_url, id }
PUT upload_url (PDF buffer)
Poll GET /v2/ocr-requests/{id} a cada 3s até completed (timeout 120s)
GET result_url → download JSON de resultado
→ OcrResponse
```

**Env vars necessárias:**
- `DHARMA_OCR_API_URL` — base URL da API
- `DHARMA_OCR_API_KEY` — Bearer token (server-side only)

**Done when:**
- [ ] `OcrRequest`, `OcrContent`, `OcrResponse` exportados com todos os campos do design
- [ ] `calculateCost(pageCount, isPdf, hasSchema)` retorna valor correto:
  - 1 PNG: `0.0015`
  - 1 PDF: `0.3015`
  - 1 PDF + schema: `6.3015`
  - 3 PDF: `0.3045`
- [ ] `extractDocument()` chama `POST /v2/ocrs/` para PNG/JPEG com base64 correto
- [ ] `extractDocument()` chama fluxo async para PDF: create → PUT → poll → download
- [ ] Polling para em `status === 'completed'` ou `'failed'` ou após 120s (lança erro de timeout)
- [ ] Vitest instalado (`npm i -D vitest`) e `"test": "vitest run"` em `package.json`
- [ ] `npm test` passa com mínimo 4 testes de `calculateCost`
- [ ] `npm run lint` limpo

**Tests:** unit (Vitest — adicionado nesta task)
**Gate:** `npm test && npm run lint`
**Commit:** `feat(ocr): add OCR lib with calculateCost and real API client`

---

### T2: Criar `app/ocr/actions.ts` — Server Action `processDocument` [P]

**What:** Criar Server Action que recebe `FormData` com o arquivo, valida server-side, chama `extractDocument()` de `lib/ocr.ts`, e retorna `ProcessDocumentResult`. Débito e log são stubs comentados com `// TODO B-002`.
**Where:** `src/app/ocr/actions.ts` (novo — fora do route group, mesmo padrão de `app/billing/actions.ts`)
**Depends on:** T1
**Reuses:** Padrão `getAuthUser()` de `app/billing/actions.ts:8`; tipos `OcrRequest`/`OcrResponse` de `lib/ocr.ts`
**Requirements:** OCR-01, OCR-06, OCR-07, OCR-10, OCR-11, OCR-12

**Done when:**
- [ ] `processDocument(formData: FormData): Promise<ProcessDocumentResult>` exportado
- [ ] Valida tipo de arquivo server-side (rejeita não-PDF/PNG/JPG com `{ ok: false, error }`)
- [ ] Valida tamanho server-side (rejeita > 10MB com `{ ok: false, error }`)
- [ ] Chama `extractDocument()` e retorna `{ ok: true, result, costUsd }` em sucesso
- [ ] Retorna `{ ok: false, error }` em qualquer exceção (sem throw para o client)
- [ ] `deductBalance()` e `logTransaction()` existem como funções stub com `// TODO B-002`
- [ ] `npm run lint` limpo

**Tests:** none (sem framework de integração; coberto manualmente via T7)
**Gate:** `npm run lint`
**Commit:** `feat(ocr): add processDocument server action with debit stubs`

---

### T3: Criar `JsonViewer` component + CSS de syntax highlight [P]

**What:** Criar componente client que renderiza JSON com syntax highlight usando CSS puro (sem dependência externa), e adicionar as classes `.json-viewer*` ao `globals.css`.
**Where:** `src/app/(dashboard)/ocr/_components/JsonViewer.tsx` + `src/app/globals.css`
**Depends on:** T1 (tipo `OcrResponse` para prop `data`)
**Reuses:** Tokens CSS existentes (`--dharma-orange`, `--font-mono`, `--off-black`, `--surface`) de `globals.css`
**Requirements:** OCR-08

**Done when:**
- [ ] `JsonViewer({ data: Record<string, unknown> })` renderiza JSON formatado com 2-space indent
- [ ] Classes CSS aplicadas por tipo de token:
  - `.json-viewer__key` — chaves de objeto (azul)
  - `.json-viewer__string` — valores string (verde)
  - `.json-viewer__number` — valores numéricos (`--dharma-orange`)
  - `.json-viewer__boolean` — true/false (roxo)
  - `.json-viewer__null` — null (cinza)
- [ ] Container `.json-viewer` usa `--font-mono`, fundo escuro, padding, overflow-x auto
- [ ] Nested objects/arrays recuados corretamente
- [ ] `npm run lint` limpo

**Tests:** none
**Gate:** `npm run lint`
**Commit:** `feat(ocr): add JsonViewer component with CSS syntax highlighting`

---

### T4: Criar `CostPreviewModal` component [P]

**What:** Criar o modal de confirmação de custo que exibe o breakdown (base + rasterização + schema) e o impacto no saldo antes de processar.
**Where:** `src/app/(dashboard)/ocr/_components/CostPreviewModal.tsx`
**Depends on:** T1 (independente de código, mas organizado após foundation)
**Reuses:** Classes CSS `.admin-modal-backdrop`, `.admin-modal`, `.admin-modal__title`, `.admin-modal__footer`, `.admin-btn`, `.btn-primary` — sem novo CSS
**Requirements:** OCR-03, OCR-04, OCR-05, OCR-15

**Interface:**
```tsx
interface CostPreviewModalProps {
  open: boolean
  filename: string
  pageCount: number
  isPdf: boolean
  hasSchema: boolean
  cost: number
  balance: number
  loading: boolean
  onConfirm: () => void
  onCancel: () => void
}
```

**Done when:**
- [ ] Modal não renderiza nada quando `open = false`
- [ ] Exibe breakdown linha a linha: "Extração base", "Rasterização PDF" (só se `isPdf`), "Schema" (só se `hasSchema`)
- [ ] Exibe "Saldo atual" e "Saldo após" (balance − cost)
- [ ] Botão "Confirmar" desabilitado e com spinner quando `loading = true`
- [ ] Botão "Cancelar" chama `onCancel`
- [ ] Quando `balance < cost`, exibe aviso "Saldo insuficiente" e desabilita "Confirmar"
- [ ] `npm run lint` limpo

**Tests:** none
**Gate:** `npm run lint`
**Commit:** `feat(ocr): add CostPreviewModal with cost breakdown`

---

### T5: Criar `OcrResult` component

**What:** Criar componente que exibe os metadados da extração (arquivo, páginas, custo debitado, timestamp) e o JSON resultante via `JsonViewer`.
**Where:** `src/app/(dashboard)/ocr/_components/OcrResult.tsx`
**Depends on:** T3 (importa `JsonViewer`)
**Reuses:** Classes CSS `.stat-card`, `.stat-card__label`, `.stat-card__value` para metadados; tipos `OcrResponse` de `lib/ocr.ts`
**Requirements:** OCR-08, OCR-09

**Interface:**
```tsx
interface OcrResultProps {
  filename: string
  pagesProcessed: number
  costUsd: number
  processedAt: string  // ISO
  data: Record<string, unknown>
}
```

**Done when:**
- [ ] Exibe 4 metadados em cards: Arquivo, Páginas, Custo (formatado "USD 0,0045"), Processado em (hora local)
- [ ] Renderiza `<JsonViewer data={data} />` abaixo dos metadados
- [ ] Custo zero exibe "USD 0,0000" (não omite)
- [ ] `npm run lint` limpo

**Tests:** none
**Gate:** `npm run lint`
**Commit:** `feat(ocr): add OcrResult component with metadata and JSON display`

---

### T6: Criar `OcrUploader` — orquestrador principal

**What:** Criar o componente client que orquestra todo o fluxo: drag-drop/seleção de arquivo, validação client-side, contagem de páginas PDF via pdfjs-dist (lazy), cálculo de custo, exibição de CostPreviewModal, disparo de `processDocument`, e exibição de `OcrResult`.
**Where:** `src/app/(dashboard)/ocr/_components/OcrUploader.tsx`
**Depends on:** T2 (`processDocument`), T4 (`CostPreviewModal`), T5 (`OcrResult`)
**Reuses:** Classes CSS `.upload-area`, `.upload-area__hint`, `.btn-primary`; `calculateCost` de `lib/ocr.ts`
**Requirements:** OCR-01, OCR-02, OCR-03, OCR-04, OCR-05, OCR-06, OCR-07, OCR-08, OCR-09, OCR-10, OCR-13, OCR-14, OCR-15, OCR-16

**Done when:**
- [ ] Área de drag-and-drop funcional (dragover + drop + click para selecionar)
- [ ] Valida client-side: tipo (PDF/PNG/JPG) e tamanho (≤ 10MB) — erro inline imediato
- [ ] Para PDF: importa `pdfjs-dist` via dynamic import e conta páginas; mostra "Lendo PDF..." enquanto conta
- [ ] Custo calculado via `calculateCost()` e exibido inline após seleção
- [ ] Botão "Processar" abre `CostPreviewModal`
- [ ] Quando `balance < cost`, botão mostra "Saldo insuficiente" e abre modal desabilitado (ou redireciona para /billing)
- [ ] Ao confirmar no modal: chama `processDocument(formData)`, exibe loading
- [ ] Em sucesso: fecha modal, renderiza `OcrResult`; em erro: exibe mensagem, não debita
- [ ] Upload de novo arquivo enquanto resultado visível limpa o resultado anterior
- [ ] Toggle "Modo avançado" exibe textarea para schema JSON; JSON inválido bloqueia com erro inline; custo recalculado com `hasSchema = true`
- [ ] `npm run lint` limpo

**Tests:** none
**Gate:** `npm run lint`
**Commit:** `feat(ocr): add OcrUploader with full upload and processing flow`

---

### T7: Integrar `ocr/page.tsx` — Server Component

**What:** Substituir o stub de 12 linhas pelo Server Component real: carrega saldo atual do usuário via Supabase e renderiza `OcrUploader`.
**Where:** `src/app/(dashboard)/ocr/page.tsx` (substituir)
**Depends on:** T6
**Reuses:** Padrão de `billing/page.tsx` (Server Component que carrega dados e passa como props); `supabaseAdmin` de `lib/supabase/admin.ts`
**Requirements:** OCR-04, OCR-05

**Done when:**
- [ ] Página busca saldo do usuário via `supabaseAdmin → financial_balance → balance_usd`
  - Enquanto B-002 não estiver implementado: retorna `0` como fallback sem quebrar
- [ ] Renderiza `<OcrUploader balance={balance} />`
- [ ] Título e subtítulo da página mantidos ("Testar OCR", descrição)
- [ ] `npm run build` passa sem erros TypeScript
- [ ] Acessar `/ocr` no browser mostra a área de upload funcional (não o stub estático)

**Tests:** none
**Gate:** `npm run build`
**Commit:** `feat(ocr): wire OCR page with balance loading and uploader`

---

## Validações Obrigatórias

### Check 1 — Granularidade

| Task | Escopo | Status |
|------|--------|--------|
| T1: lib/ocr.ts + Vitest | 1 módulo lib + 1 arquivo de teste | ✅ |
| T2: actions.ts | 1 Server Action | ✅ |
| T3: JsonViewer + CSS | 1 componente + CSS co-located | ✅ |
| T4: CostPreviewModal | 1 componente | ✅ |
| T5: OcrResult | 1 componente | ✅ |
| T6: OcrUploader | 1 componente (complexo, mas 1 arquivo) | ✅ |
| T7: page.tsx | 1 arquivo (substituição) | ✅ |

### Check 2 — Diagrama × Definição

| Task | Depends on (corpo) | Diagrama mostra | Status |
|------|-------------------|-----------------|--------|
| T1 | None | start → T1 → T2, T3, T4 | ✅ |
| T2 | T1 | T1 → T2 | ✅ |
| T3 | T1 | T1 → T3 | ✅ |
| T4 | T1 | T1 → T4 | ✅ |
| T5 | T3 | T3 → T5 | ✅ |
| T6 | T2, T4, T5 | T2, T4, T5 → T6 | ✅ |
| T7 | T6 | T6 → T7 | ✅ |

### Check 3 — Cobertura de Testes

| Task | Camada criada | Matrix requer | Task diz | Status |
|------|--------------|---------------|----------|--------|
| T1 | lib function (financeira) | none* | unit (Vitest adicionado) | ✅ acima do mínimo |
| T2 | Server Action | none | none | ✅ |
| T3 | Client Component | none | none | ✅ |
| T4 | Client Component | none | none | ✅ |
| T5 | Client Component | none | none | ✅ |
| T6 | Client Component | none | none | ✅ |
| T7 | Server Component | none | none | ✅ |

*Matrix diz "none" para todas as camadas (sem framework configurado). T1 adiciona Vitest para `calculateCost` por ser lógica financeira crítica — acima do mínimo, não abaixo.

---

## Mapa de Execução Paralela

```
Phase 1:
  T1 ──────────────────────────────────────────┐
                                               ↓
Phase 2 (após T1, paralelo):                  T2 [P] ──┐
  T1 → T3 [P] ──→ T5 ─────────────────────────────────┼──→ T6 ──→ T7
  T1 → T4 [P] ──────────────────────────────────────────┘
       T2 [P] ──┘

Resumo:
  Início    → T1
  Após T1   → T2 [P], T3 [P], T4 [P]  (3 agentes paralelos)
  Após T3   → T5
  Após T2 + T4 + T5 → T6
  Após T6   → T7
```

**Total:** 7 tasks | 3 paralelas na Phase 2 | ~5 "rodadas" de execução
