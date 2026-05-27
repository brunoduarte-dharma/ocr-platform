"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { stripe, CREDIT_PACKAGES } from "@/lib/stripe";
import { redirect } from "next/navigation";

async function getAuthUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  return user;
}

export async function getBalance() {
  const user = await getAuthUser();

  const { data } = await supabaseAdmin
    .from("credits")
    .select("balance")
    .eq("user_id", user.id)
    .single();

  return data?.balance ?? 0;
}

export async function getTransactions() {
  const user = await getAuthUser();

  const { data } = await supabaseAdmin
    .from("credit_transactions")
    .select("id, type, amount, description, created_at, stripe_checkout_session_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return data ?? [];
}

export async function createCheckoutSession(packageId: string) {
  const user = await getAuthUser();

  const pkg = CREDIT_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) throw new Error("Pacote inválido");
  if (!pkg.priceId) throw new Error("Price ID não configurado para este pacote");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [{ price: pkg.priceId, quantity: 1 }],
    customer_email: user.email,
    metadata: {
      user_id: user.id,
      package_id: pkg.id,
      credits: String(pkg.credits),
    },
    success_url: `${appUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/billing`,
  });

  redirect(session.url!);
}
