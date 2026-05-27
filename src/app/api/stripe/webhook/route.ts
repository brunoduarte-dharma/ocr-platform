import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import Stripe from "stripe";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Sem assinatura" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    if (session.payment_status !== "paid") return NextResponse.json({ ok: true });

    const userId = session.metadata?.user_id;
    const credits = parseInt(session.metadata?.credits ?? "0", 10);
    const packageId = session.metadata?.package_id ?? "";

    if (!userId || credits <= 0) {
      return NextResponse.json({ error: "Metadata inválida" }, { status: 400 });
    }

    // Upsert saldo de créditos
    await supabaseAdmin.rpc("add_credits", {
      p_user_id: userId,
      p_amount: credits,
      p_session_id: session.id,
      p_description: `Compra pacote ${packageId} — ${credits} créditos`,
    });
  }

  return NextResponse.json({ ok: true });
}

// Desabilita body parsing do Next.js — Stripe precisa do raw body para validar assinatura
export const config = { api: { bodyParser: false } };
