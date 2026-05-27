import Link from "next/link";

export default function BillingSuccessPage() {
  return (
    <div className="page-content">
      <div className="billing-success">
        <div className="billing-success__icon">✓</div>
        <h1 className="billing-success__title">Pagamento confirmado!</h1>
        <p className="billing-success__desc">
          Seus créditos serão adicionados em alguns instantes.
          Atualize a página de créditos se não aparecerem imediatamente.
        </p>
        <div className="billing-success__actions">
          <Link href="/billing" className="admin-btn admin-btn--primary">Ver meus créditos</Link>
          <Link href="/ocr" className="admin-btn">Testar OCR</Link>
        </div>
      </div>
    </div>
  );
}
