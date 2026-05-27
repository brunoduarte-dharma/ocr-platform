"use client";

import { useTransition } from "react";
import { createCheckoutSession } from "@/app/billing/actions";

export default function BuyButton({ packageId, highlight }: { packageId: string; highlight?: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      className={`billing-pkg__btn ${highlight ? "billing-pkg__btn--primary" : ""}`}
      disabled={pending}
      onClick={() => startTransition(() => createCheckoutSession(packageId))}
    >
      {pending ? "Redirecionando…" : "Comprar"}
    </button>
  );
}
