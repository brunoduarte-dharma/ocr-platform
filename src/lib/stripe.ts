import Stripe from "stripe";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY não configurada");
  _stripe = new Stripe(key, { apiVersion: "2026-04-22.dahlia" });
  return _stripe;
}

// Alias lazy para código existente que importa `stripe` diretamente.
export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return getStripe()[prop as keyof Stripe];
  },
});

export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price: number;       // em centavos (BRL)
  priceId: string;     // Stripe Price ID
  highlight?: boolean;
  badge?: string;
}

export const CREDIT_PACKAGES: CreditPackage[] = [
  {
    id: "starter",
    name: "Starter",
    credits: 500,
    price: 4900,
    priceId: process.env.STRIPE_PRICE_STARTER ?? "",
  },
  {
    id: "pro",
    name: "Pro",
    credits: 2000,
    price: 14900,
    priceId: process.env.STRIPE_PRICE_PRO ?? "",
    highlight: true,
    badge: "Mais popular",
  },
  {
    id: "business",
    name: "Business",
    credits: 10000,
    price: 59900,
    priceId: process.env.STRIPE_PRICE_BUSINESS ?? "",
    badge: "Melhor custo-benefício",
  },
];
