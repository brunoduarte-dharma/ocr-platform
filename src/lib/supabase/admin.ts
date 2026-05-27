import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null

export function getSupabaseAdmin(): SupabaseClient {
  if (_client) return _client

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL não configurada")
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada")

  _client = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  return _client
}

// Alias para retrocompatibilidade com código existente que importa supabaseAdmin diretamente.
// Prefer getSupabaseAdmin() em código novo.
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return getSupabaseAdmin()[prop as keyof SupabaseClient]
  },
})
