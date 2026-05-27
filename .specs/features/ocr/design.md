# OCR Design

**Spec:** `.specs/features/ocr/spec.md`
**Status:** Draft

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│  /ocr (Server Component)                                │
│  Carrega: user.id, saldo atual via supabaseAdmin        │
│  Renderiza: <OcrUploader balance={balance} />           │
└─────────────────────┬───────────────────────────────────┘
                      │ props
┌─────────────────────▼───────────────────────────────────┐
│  OcrUploader (Client Component)                         │
│  Estado: file, pageCount, isPdf, schema, cost, result   │
│                                                         │
│  1. file selecionado → valida tipo/tamanho              │
│  2. se PDF → pdfjs-dist conta páginas (lazy import)     │
│  3. calcula custo via calculateCost()                   │
│  4. renderiza CostPreview inline                        │
│  5. usuário clica Processar → abre CostPreviewModal     │
│  6. usuário confirma → chama processDocument() action   │
│  7. recebe resultado → passa para OcrResult             │
└──────┬──────────────────────────────┬───────────────────┘
       │                              │
┌──────▼──────────┐        ┌──────────▼──────────────────┐
│ CostPreviewModal│        │ OcrResult                   │
│ (Client)        │        │ (Client)                    │
│ Mostra:         │        │ Mostra:                     │
│ - breakdown     │        │ - metadados (arquivo,        │
│ - saldo atual   │        │   páginas, custo, timestamp) │
│ - confirmar /   │        │ - JsonViewer (JSON +         │
│   cancelar      │        │   syntax highlight)         │
└─────────────────┘        └─────────────────────────────┘

Server Action: processDocument(formData)
├── valida arquivo (tipo, tamanho) server-side
├── chama lib/ocr.ts → extractDocument() [mock agora]
├── se sucesso → deductBalance() [TODO: B-002]
│              → logTransaction()
└── retorna ProcessDocumentResult

lib/ocr.ts
├── calculateCost(pageCount, isPdf, hasSchema) → number
├── extractDocument(req: OcrRequest) → OcrResponse  [mock]
└── [TODO B-001: trocar mock por chamada real à API]
```

---

## Code Reuse Analysis

### Existing Components / Patterns

| O que | Onde | Como reutilizar |
|-------|------|-----------------|
| Padrão Server Action | `app/billing/actions.ts` | Mesmo padrão: `"use server"`, `getAuthUser()` guard, retorna objeto (não throw) |
| `supabaseAdmin` | `lib/supabase/admin.ts` | Débito de saldo e log de transação — requer `service_role` |
| `createClient` (server) | `lib/supabase/server.ts` | Carregar saldo na page.tsx |
| CSS `.upload-area` | `globals.css:939` | Estende o estilo existente; não duplicar |
| CSS `.admin-modal-backdrop` / `.admin-modal` | `globals.css:1174` | Reusar para o `CostPreviewModal` — mesmas classes |
| CSS `.btn-primary` | `globals.css:924` | Botão "Confirmar" no modal |
| Guard `getAuthUser()` | `app/billing/actions.ts:8` | Copiar mesma função no `app/ocr/actions.ts` |

### Integration Points

| Sistema | Como conecta |
|---------|-------------|
| Supabase `financial_balance` | `deductBalance()` — TODO pós billing refactor (B-002) |
| Supabase `ocr_transactions` | `logTransaction()` — insere linha pós sucesso |
| `lib/ocr.ts` | Mock agora; interface estável para troca futura (B-001) |

---

## Components

### `app/(dashboard)/ocr/page.tsx` — Server Component

- **Purpose:** Carrega o saldo atual do usuário e passa como prop para o OcrUploader.
- **Location:** `src/app/(dashboard)/ocr/page.tsx`
- **Interface:**
  ```tsx
  // Sem props (Server Component)
  // Busca: supabaseAdmin → financial_balance → balance_usd
  // Renderiza: <OcrUploader balance={number} />
  ```
- **Dependencies:** `lib/supabase/server.ts`, `supabaseAdmin`
- **Reuses:** Padrão de `billing/page.tsx` (carrega dados, passa para client component)

---

### `app/(dashboard)/ocr/_components/OcrUploader.tsx` — Client Component

- **Purpose:** Orquestra todo o fluxo de upload: seleção de arquivo, contagem de páginas, cálculo de custo, confirmação e disparo do processamento.
- **Location:** `src/app/(dashboard)/ocr/_components/OcrUploader.tsx`
- **Interface:**
  ```tsx
  interface OcrUploaderProps {
    balance: number // saldo atual em USD
  }

  // Estado interno:
  // file: File | null
  // pageCount: number
  // isPdf: boolean
  // schema: string       // texto bruto do schema (P2)
  // schemaMode: boolean  // toggle modo avançado (P2)
  // cost: number         // calculado dinamicamente
  // status: 'idle' | 'reading' | 'confirming' | 'processing' | 'done' | 'error'
  // result: OcrResponse | null
  // errorMsg: string
  ```
- **Dependencies:** `CostPreviewModal`, `OcrResult`, `lib/ocr.ts` (calculateCost), `app/ocr/actions.ts` (processDocument)
- **Reuses:** Classes CSS `.upload-area`, `.upload-area__hint` do globals.css

**Lógica de contagem de páginas (PDF):**
```ts
// Lazy import — só carrega pdfjs-dist quando necessário
async function getPdfPageCount(file: File): Promise<number> {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
  GlobalWorkerOptions.workerSrc =
    `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsVersion}/pdf.worker.min.js`
  const buffer = await file.arrayBuffer()
  const pdf = await getDocument({ data: buffer }).promise
  return pdf.numPages
}
```

---

### `app/(dashboard)/ocr/_components/CostPreviewModal.tsx` — Client Component

- **Purpose:** Modal de confirmação exibido antes do processamento. Mostra breakdown de custo e saldo atual.
- **Location:** `src/app/(dashboard)/ocr/_components/CostPreviewModal.tsx`
- **Interface:**
  ```tsx
  interface CostPreviewModalProps {
    open: boolean
    filename: string
    pageCount: number
    isPdf: boolean
    hasSchema: boolean
    cost: number       // total calculado
    balance: number    // saldo atual (para mostrar saldo pós-débito)
    loading: boolean   // true enquanto processDocument() está rodando
    onConfirm: () => void
    onCancel: () => void
  }
  ```
- **Reuses:** Classes CSS `.admin-modal-backdrop`, `.admin-modal`, `.admin-modal__title`, `.admin-modal__footer`, `.admin-btn`, `.btn-primary` — sem adicionar CSS novo para o modal

**Layout do breakdown:**
```
Extração base    3 páginas × $0,0015    $0,0045
Rasterização PDF                        $0,3000
─────────────────────────────────────────────
Total                                   $0,3045

Seu saldo atual:   $4,70
Saldo após:        $4,40
```

---

### `app/(dashboard)/ocr/_components/OcrResult.tsx` — Client Component

- **Purpose:** Exibe metadados da extração e o JSON resultante com syntax highlight.
- **Location:** `src/app/(dashboard)/ocr/_components/OcrResult.tsx`
- **Interface:**
  ```tsx
  interface OcrResultProps {
    filename: string
    pagesProcessed: number
    costUsd: number
    processedAt: string  // ISO timestamp
    data: Record<string, unknown>
  }
  ```
- **Dependencies:** `JsonViewer`
- **Reuses:** Classes CSS `.stat-card`, `.stat-card__label`, `.stat-card__value` para os metadados

---

### `app/(dashboard)/ocr/_components/JsonViewer.tsx` — Client Component

- **Purpose:** Renderiza JSON com syntax highlight via CSS, sem dependência externa.
- **Location:** `src/app/(dashboard)/ocr/_components/JsonViewer.tsx`
- **Interface:**
  ```tsx
  interface JsonViewerProps {
    data: Record<string, unknown>
  }
  ```
- **Implementation:** Converte o JSON para string com `JSON.stringify(data, null, 2)`, depois aplica regex para envolver tokens em `<span>` com classes CSS. Sem biblioteca externa.
- **CSS classes** (adicionadas em globals.css):
  ```css
  .json-viewer           /* container: fundo escuro, monospace */
  .json-viewer__key      /* cor: azul */
  .json-viewer__string   /* cor: verde */
  .json-viewer__number   /* cor: laranja (--dharma-orange) */
  .json-viewer__boolean  /* cor: roxo */
  .json-viewer__null     /* cor: cinza */
  ```

---

### `app/ocr/actions.ts` — Server Action

- **Purpose:** Recebe o arquivo via FormData, chama a API de OCR (mock), debita saldo e loga transação.
- **Location:** `src/app/ocr/actions.ts`
- **Interface:**
  ```ts
  "use server"

  export async function processDocument(
    formData: FormData
  ): Promise<ProcessDocumentResult>

  type ProcessDocumentResult =
    | { ok: true;  result: OcrResponse; costUsd: number }
    | { ok: false; error: string }
  ```
- **Fluxo interno:**
  1. `getAuthUser()` — autenticação
  2. Extrai `file`, `schema?` do FormData
  3. Valida tipo e tamanho server-side (não confiar só no client)
  4. `extractDocument(req)` via `lib/ocr.ts`
  5. Se sucesso:
     - `deductBalance(userId, costUsd, description)` ← **TODO B-002** (stub que não faz nada até billing refactor)
     - `logTransaction(userId, costUsd, filename, pagesProcessed)` ← **TODO B-002** (mesmo stub)
  6. Retorna `{ ok: true, result, costUsd }` ou `{ ok: false, error }`
- **Reuses:** Padrão `getAuthUser()` de `app/billing/actions.ts:8`

---

### `lib/ocr.ts` — OCR Client

- **Purpose:** Encapsula toda lógica de comunicação com a API DharmaOCR v2. Dois fluxos: sync para PNG/JPEG, async para PDF.
- **Location:** `src/lib/ocr.ts`
- **Auth:** `Authorization: Bearer ${process.env.DHARMA_OCR_API_KEY}` (server-side only)
- **Base URL:** a definir via `DHARMA_OCR_API_URL` env var
- **Interface:**
  ```ts
  export interface OcrRequest {
    file: Buffer
    filename: string
    mimeType: 'application/pdf' | 'image/png' | 'image/jpeg'
    pageCount: number
    schema?: Record<string, unknown>  // JSON Schema com chave "properties"
  }

  export interface OcrContent {
    text:   string | null
    header: string | null
    footer: string | null
    margin: string | null
  }

  export interface OcrResponse {
    id: string
    content: OcrContent
    pagesProcessed: number
    postprocessContent: Record<string, unknown> | null  // resultado do schema
    costUsd: number  // calculado pelo playground, não retornado pela API
  }

  export function calculateCost(pageCount: number, isPdf: boolean, hasSchema: boolean): number
  export async function extractDocument(req: OcrRequest): Promise<OcrResponse>
  ```

**Fluxo sync (PNG/JPEG) — `POST /v2/ocrs/`:**
```ts
const b64image = `data:${req.mimeType};base64,${req.file.toString('base64')}`
const body = {
  b64image,
  model: 'full',
  ...(req.schema && { postprocess_config: { app_name: 'extract', output_schema: req.schema } })
}
// → response: { id, content: { text, header, footer, margin }, metadata, postprocess_content }
```

**Fluxo async (PDF) — 3 passos:**
```ts
// 1. Criar request → receber upload_url + id
POST /v2/ocr-requests/ { filename: req.filename, model: 'full', ...postprocess_config? }

// 2. Upload do PDF via PUT para a URL pré-assinada do S3
PUT upload_url (body: PDF buffer, Content-Type: application/pdf)

// 3. Polling até status "completed" ou "failed" (a cada 3s, timeout 120s)
GET /v2/ocr-requests/{id}
// quando completed: result_url → GET result_url → array de páginas com content
```
```

---

## Data Models

### `OcrContent` e `OcrResponse` (contrato real da API v2)

```ts
// Sync (PNG/JPEG) — resposta imediata de POST /v2/ocrs/
interface ApiSyncResponse {
  id: string
  content: { text: string | null; header: string | null; footer: string | null; margin: string | null }
  metadata: { num_pages: number; total_time: number; failed_pages: number[]; truncated_pages: number[] }
  postprocess_content?: Record<string, unknown> | null
}

// Async (PDF) — resposta de GET /v2/ocr-requests/{id} quando completed
interface ApiAsyncStatusResponse {
  id: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  result_url?: string       // pré-assinada S3, só quando completed
  total_pages?: number
  metadata?: { num_pages: number; total_time: number; failed_pages: number[]; truncated_pages: number[] }
  failure_reason?: string
}

// O result_url aponta para um JSON com array de páginas — estrutura a confirmar em runtime
```

### `OcrTransaction` (Supabase — tabela `ocr_transactions`)

```ts
interface OcrTransaction {
  id: string              // uuid
  user_id: string         // fk → auth.users
  filename: string
  pages_processed: number
  cost_usd: number        // DECIMAL(10,4)
  has_schema: boolean
  created_at: string      // timestamptz
}
```

> **Nota:** Esta tabela é criada junto com a migração de billing (B-002). Até lá, `logTransaction()` é stub.

### Custo — função pura (compartilhada client/server)

```ts
// Em lib/ocr.ts — sem estado, sem I/O
export function calculateCost(
  pageCount: number,
  isPdf: boolean,
  hasSchema: boolean
): number {
  let cost = pageCount * 0.0015   // USD 1,50 / 1.000 páginas
  if (isPdf)      cost += 0.30   // rasterização
  if (hasSchema)  cost += 6.00   // schema de output
  return Math.round(cost * 10000) / 10000  // 4 casas decimais
}
```

---

## Error Handling Strategy

| Cenário | Onde trata | O que o usuário vê |
|---------|------------|-------------------|
| Arquivo > 10MB | OcrUploader (client) | Erro inline, sem abrir modal |
| Tipo inválido | OcrUploader (client) | Erro inline |
| PDF corrompido (0 páginas) | OcrUploader (client, pdfjs) | "Não foi possível ler este PDF" |
| Saldo insuficiente | OcrUploader (client, antes do modal) | Banner "Saldo insuficiente — adicione créditos em Cobrança" |
| Erro da API / timeout | `extractDocument()` → action → client | "Serviço temporariamente indisponível." Saldo não debitado |
| Erro de validação server-side | Server Action → `{ ok: false }` | Mensagem do erro retornado |

---

## Tech Decisions

| Decisão | Escolha | Motivo |
|---------|---------|--------|
| Contagem de páginas PDF | `pdfjs-dist` lazy import no client | Evita upload antes de mostrar custo; lazy import minimiza bundle inicial |
| Worker do pdfjs | CDN (`cdnjs.cloudflare.com`) | Evita copiar 300KB para `/public`; OCR page não é crítica de offline |
| Syntax highlight JSON | Componente custom + CSS (sem lib) | Zero dependência extra; codebase já é CSS-first; JSON de resultado é pequeno |
| Upload para OCR | FormData via Server Action (sem Supabase Storage) | Processamento in-memory é suficiente; sem necessidade de persistir arquivo |
| Débito de saldo | Stub com TODO até B-002 | Desbloqueia OCR-01 a OCR-10 sem esperar billing refactor |
| `calculateCost` | Função pura em `lib/ocr.ts` | Reutilizada por client (preview) e server (validação) sem duplicação |

---

## Dependências de Implementação

```
OCR-01 a OCR-07  →  independentes de B-002, podem ser implementados agora
OCR-08 a OCR-09  →  independentes de B-002, podem ser implementados agora
OCR-10           →  independente (é o "não debitar em erro" — stub não debita)
OCR-11 a OCR-12  →  bloqueados por B-002 (billing refactor)
OCR-13 a OCR-16  →  P2, independentes de B-002 no que se refere a UI/schema
```

**Ordem de implementação sugerida:**
1. `lib/ocr.ts` — calculateCost + mock extractDocument
2. `app/ocr/actions.ts` — processDocument com stub de debit
3. `OcrUploader` + drag-drop + contagem de páginas
4. `CostPreviewModal`
5. `OcrResult` + `JsonViewer`
6. `ocr/page.tsx` — integra tudo
7. CSS em globals.css (json-viewer + ajustes ocr)
8. OCR-11/12 — após B-002

---

## Concerns do Codebase Relevantes

- **[HIGH] No Test Coverage:** O `calculateCost()` é financeiro — é a função mais crítica desta feature. Deve ter testes unitários. Esse é o ponto de entrada ideal para adicionar Vitest ao projeto (função pura, zero dependência de framework).
- **[HIGH] Supabase Types Not Generated:** `logTransaction()` e `deductBalance()` vão operar em tabelas novas — garantir que sejam criadas com tipos corretos na migração de B-002.
