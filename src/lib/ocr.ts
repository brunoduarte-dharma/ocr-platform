export interface OcrRequest {
  file: Buffer
  filename: string
  mimeType: 'application/pdf' | 'image/png' | 'image/jpeg'
  pageCount: number
  schema?: Record<string, unknown>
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
  postprocessContent: Record<string, unknown> | null
  costUsd: number
  raw: Record<string, unknown>
}

export function calculateCost(pageCount: number, isPdf: boolean, hasSchema: boolean): number {
  let cost = pageCount * 0.0015
  if (isPdf)     cost += 0.30
  if (hasSchema) cost += 6.00
  return Math.round(cost * 10000) / 10000
}

function apiUrl(): string {
  const url = process.env.DHARMA_OCR_API_URL
  if (!url) throw new Error('DHARMA_OCR_API_URL não configurada')
  return url.replace(/\/+$/, '')
}

function authHeaders(): Record<string, string> {
  const key = process.env.DHARMA_OCR_API_KEY
  if (!key) throw new Error('DHARMA_OCR_API_KEY não configurada')
  return { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
}

export async function extractDocument(req: OcrRequest): Promise<OcrResponse> {
  return req.mimeType === 'application/pdf' ? extractPdf(req) : extractImage(req)
}

async function extractImage(req: OcrRequest): Promise<OcrResponse> {
  const b64image = `data:${req.mimeType};base64,${req.file.toString('base64')}`
  const body: Record<string, unknown> = { b64image, model: 'full' }

  if (req.schema) {
    body.postprocess_config = { app_name: 'extract', output_schema: req.schema }
  }

  const res = await fetch(`${apiUrl()}/v2/ocrs/`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error((err as { detail?: string }).detail ?? 'Erro na extração')
  }

  const data = await res.json()
  return {
    id: data.id,
    content: data.content,
    pagesProcessed: data.metadata?.num_pages ?? 1,
    postprocessContent: data.postprocess_content ?? null,
    costUsd: calculateCost(req.pageCount, false, !!req.schema),
    raw: data,
  }
}

async function extractPdf(req: OcrRequest): Promise<OcrResponse> {
  const base = apiUrl()
  const headers = authHeaders()

  // Passo 1: criar request e obter upload_url
  const createBody: Record<string, unknown> = { filename: req.filename, model: 'full' }
  if (req.schema) {
    createBody.postprocess_config = { app_name: 'extract', output_schema: req.schema }
  }

  const createRes = await fetch(`${base}/v2/ocr-requests/`, {
    method: 'POST',
    headers,
    body: JSON.stringify(createBody),
  })

  if (!createRes.ok) {
    const err = await createRes.json().catch(() => ({ detail: createRes.statusText }))
    throw new Error((err as { detail?: string }).detail ?? 'Erro ao criar request de OCR')
  }

  const { id, upload_url } = await createRes.json()

  // Passo 2: upload do PDF para a URL pré-assinada
  const uploadRes = await fetch(upload_url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/pdf' },
    body: req.file as unknown as BodyInit,
  })

  if (!uploadRes.ok) throw new Error('Erro ao fazer upload do PDF')

  // Passo 3: polling até completed ou failed (timeout 120s)
  const POLL_INTERVAL_MS = 3_000
  const TIMEOUT_MS = 120_000
  const deadline = Date.now() + TIMEOUT_MS

  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS))

    const statusRes = await fetch(`${base}/v2/ocr-requests/${id}`, {
      headers: { Authorization: headers.Authorization },
    })

    if (!statusRes.ok) throw new Error('Erro ao verificar status do OCR')

    const status = await statusRes.json()

    if (status.status === 'failed') {
      throw new Error(status.failure_reason ?? 'Processamento do PDF falhou')
    }

    if (status.status === 'completed') {
      // result_url aponta para JSON com o resultado — estrutura: array de páginas ou objeto único
      // SPEC_DEVIATION: formato exato de result_url não documentado na OpenAPI; tratado defensivamente
      const resultRes = await fetch(status.result_url)
      if (!resultRes.ok) throw new Error('Erro ao baixar resultado do OCR')

      const raw = await resultRes.json()
      const pages: Array<{ content?: OcrContent }> =
        raw.pages ?? (Array.isArray(raw) ? raw : [raw])

      const content: OcrContent = {
        text:   pages.map(p => p.content?.text ?? '').filter(Boolean).join('\n\n') || null,
        header: pages[0]?.content?.header ?? null,
        footer: pages[pages.length - 1]?.content?.footer ?? null,
        margin: null,
      }

      const pagesProcessed = status.metadata?.num_pages ?? status.total_pages ?? req.pageCount

      return {
        id,
        content,
        pagesProcessed,
        postprocessContent: status.postprocess_content ?? null,
        costUsd: calculateCost(pagesProcessed, true, !!req.schema),
        raw,
      }
    }
  }

  throw new Error('Tempo limite de processamento excedido (120s)')
}
