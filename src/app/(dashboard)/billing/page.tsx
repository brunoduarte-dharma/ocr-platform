import { getBalance, getTransactions } from "@/app/billing/actions";
import { CREDIT_PACKAGES } from "@/lib/stripe";
import BuyButton from "./_components/BuyButton";

function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

const TYPE_LABEL: Record<string, string> = {
  purchase: "Compra",
  usage: "Uso",
  refund: "Reembolso",
  bonus: "Bônus",
};

const TYPE_SIGN: Record<string, string> = {
  purchase: "+",
  refund: "+",
  bonus: "+",
  usage: "",
};

export default async function BillingPage() {
  const [balance, transactions] = await Promise.all([getBalance(), getTransactions()]);

  return (
    <div className="page-content">
      <h1 className="page-title">Créditos</h1>
      <p className="page-sub">Compre créditos para usar a API do DharmaOCR.</p>

      {/* Saldo atual */}
      <div className="billing-balance">
        <div className="billing-balance__info">
          <span className="billing-balance__label">Saldo atual</span>
          <span className="billing-balance__value">{balance.toLocaleString("pt-BR")}</span>
          <span className="billing-balance__unit">créditos</span>
        </div>
        <p className="billing-balance__hint">1 crédito = 1 página processada pela API</p>
      </div>

      {/* Pacotes */}
      <h2 className="billing-section-title">Comprar créditos</h2>
      <div className="billing-packages">
        {CREDIT_PACKAGES.map((pkg) => (
          <div key={pkg.id} className={`billing-pkg ${pkg.highlight ? "billing-pkg--highlight" : ""}`}>
            {pkg.badge && <span className="billing-pkg__badge">{pkg.badge}</span>}
            <span className="billing-pkg__name">{pkg.name}</span>
            <div className="billing-pkg__credits">
              {pkg.credits.toLocaleString("pt-BR")}
              <span className="billing-pkg__credits-unit"> créditos</span>
            </div>
            <div className="billing-pkg__price">{formatBRL(pkg.price)}</div>
            <div className="billing-pkg__per">
              {formatBRL(Math.round(pkg.price / pkg.credits * 1000) / 10)} por 10 créditos
            </div>
            <BuyButton packageId={pkg.id} highlight={pkg.highlight} />
          </div>
        ))}
      </div>

      {/* Histórico */}
      <h2 className="billing-section-title">Histórico de transações</h2>
      {transactions.length === 0 ? (
        <p className="billing-empty">Nenhuma transação ainda.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Descrição</th>
                <th>Créditos</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td><span className={`admin-badge ${t.type === "purchase" ? "admin-badge--active" : ""}`}>{TYPE_LABEL[t.type] ?? t.type}</span></td>
                  <td>{t.description ?? "—"}</td>
                  <td className={t.amount > 0 ? "billing-tx--positive" : "billing-tx--negative"}>
                    {TYPE_SIGN[t.type]}{Math.abs(t.amount).toLocaleString("pt-BR")}
                  </td>
                  <td>{formatDate(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
