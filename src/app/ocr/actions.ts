"use server";

import { createClient } from "@/lib/supabase/server";
import { extractDocument, OcrRequest, OcrResponse } from "@/lib/ocr";

// TODO B-002: implementar após migração do modelo de billing para saldo financeiro USD
async function deductBalance(_userId: string, _amount: number, _filename: string) {}
async function logTransaction(_userId: string, _result: OcrResponse) {}

async function getAuthUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  return user;
}

type ProcessDocumentResult =
  | { ok: true; result: OcrResponse; costUsd: number }
  | { ok: false; error: string };

const ACCEPTED_TYPES = ["application/pdf", "image/png", "image/jpeg"] as const;
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export async function processDocument(formData: FormData): Promise<ProcessDocumentResult> {
  try {
    const user = await getAuthUser();

    const file = formData.get("file") as File | null;
    const schemaRaw = formData.get("schema") as string | null;

    if (!file || typeof file === "string") {
      return { ok: false, error: "Arquivo não enviado" };
    }

    if (!ACCEPTED_TYPES.includes(file.type as typeof ACCEPTED_TYPES[number])) {
      return { ok: false, error: "Tipo de arquivo não suportado. Envie PDF, PNG ou JPG." };
    }

    if (file.size > MAX_SIZE_BYTES) {
      return { ok: false, error: "Arquivo excede o limite de 10MB." };
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    let schema: Record<string, unknown> | undefined;
    if (schemaRaw) {
      try {
        schema = JSON.parse(schemaRaw) as Record<string, unknown>;
      } catch {
        return { ok: false, error: "Schema JSON inválido." };
      }
    }

    const req: OcrRequest = {
      file: buffer,
      filename: file.name,
      mimeType: file.type as OcrRequest["mimeType"],
      pageCount: 1,
      schema,
    };

    const result = await extractDocument(req);

    await deductBalance(user.id, result.costUsd, file.name);
    await logTransaction(user.id, result);

    return { ok: true, result, costUsd: result.costUsd };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return { ok: false, error: message };
  }
}
