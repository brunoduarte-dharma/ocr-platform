"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { randomBytes, createHash } from "crypto";

async function assertAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") throw new Error("Acesso negado");
}

export async function listUsers() {
  await assertAdmin();

  const { data: profiles, error } = await supabaseAdmin
    .from("profiles")
    .select("id, role, full_name, created_at")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const ids = profiles?.map((p) => p.id) ?? [];
  const { data: { users } } = await supabaseAdmin.auth.admin.listUsers();

  const emailMap = Object.fromEntries(users.map((u) => [u.id, u.email]));

  return profiles?.map((p) => ({
    ...p,
    email: emailMap[p.id] ?? "",
  })) ?? [];
}

export async function inviteUser(email: string) {
  await assertAdmin();

  const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001"}/auth/callback`,
  });

  if (error) throw error;
}

export async function generateApiKey(userId: string, name: string) {
  await assertAdmin();

  const raw = `dk_live_${randomBytes(24).toString("hex")}`;
  const prefix = raw.slice(0, 15);
  const key_hash = createHash("sha256").update(raw).digest("hex");

  const { error } = await supabaseAdmin.from("api_keys").insert({
    user_id: userId,
    name,
    key_hash,
    prefix,
  });

  if (error) throw error;

  return raw;
}

export async function revokeApiKey(keyId: string) {
  await assertAdmin();

  const { error } = await supabaseAdmin
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", keyId)
    .is("revoked_at", null);

  if (error) throw error;
}

export async function listApiKeys() {
  await assertAdmin();

  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .select("id, user_id, name, prefix, created_at, last_used_at, revoked_at")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const { data: { users } } = await supabaseAdmin.auth.admin.listUsers();
  const emailMap = Object.fromEntries(users.map((u) => [u.id, u.email]));

  return data?.map((k) => ({ ...k, email: emailMap[k.user_id] ?? "" })) ?? [];
}

export async function getAdminStats() {
  await assertAdmin();

  const [{ count: totalUsers }, { count: totalKeys }, { count: activeKeys }] = await Promise.all([
    supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("api_keys").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("api_keys").select("*", { count: "exact", head: true }).is("revoked_at", null),
  ]);

  return { totalUsers: totalUsers ?? 0, totalKeys: totalKeys ?? 0, activeKeys: activeKeys ?? 0 };
}
