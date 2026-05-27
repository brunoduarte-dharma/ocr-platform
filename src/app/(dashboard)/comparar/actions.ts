"use server"

import { createClient } from "@/lib/supabase/server"
import { extractDocument, OcrRequest } from "@/lib/ocr"

export interface PageResult {
  text:   string | null
  header: string | null
  footer: string | null
}

export type CompareResult =
  | { ok: true;  pages: PageResult[] }
  | { ok: false; error: string }

export async function compareDharmaOcr(formData: FormData): Promise<CompareResult> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Não autenticado' }

    const file = formData.get('file') as File | null
    if (!file) return { ok: false, error: 'Arquivo não enviado' }

    const buffer = Buffer.from(await file.arrayBuffer())
    const req: OcrRequest = {
      file: buffer,
      filename: file.name,
      mimeType: file.type as OcrRequest['mimeType'],
      pageCount: 1,
    }

    const result = await extractDocument(req)

    // PDFs retornam raw.pages (array por página); imagens retornam objeto único
    type RawPage = { content?: { text?: string | null; header?: string | null; footer?: string | null } }
    const rawPages = (result.raw as Record<string, unknown>).pages as RawPage[] | undefined

    const pages: PageResult[] = rawPages
      ? rawPages.map(p => ({
          text:   p.content?.text   ?? null,
          header: p.content?.header ?? null,
          footer: p.content?.footer ?? null,
        }))
      : [{ text: result.content.text, header: result.content.header, footer: result.content.footer }]

    return { ok: true, pages }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro desconhecido' }
  }
}
