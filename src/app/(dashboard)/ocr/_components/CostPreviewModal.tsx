"use client"

interface CostPreviewModalProps {
  open: boolean
  filename: string
  pageCount: number
  isPdf: boolean
  hasSchema: boolean
  cost: number
  balance: number
  loading: boolean
  onConfirm: () => void
  onCancel: () => void
}

const BASE_COST_PER_PAGE = 0.0015
const PDF_RASTERIZATION_COST = 0.30
const SCHEMA_COST = 6.0

export default function CostPreviewModal(props: CostPreviewModalProps) {
  if (!props.open) return null

  const { filename, pageCount, isPdf, hasSchema, cost, balance, loading, onConfirm, onCancel } = props

  const insufficient = balance < cost
  const saldoApos = balance - cost
  const canConfirm = !loading && !insufficient

  const baseCost = pageCount * BASE_COST_PER_PAGE

  return (
    <div className="admin-modal-backdrop">
      <div className="admin-modal">
        <h2 className="admin-modal__title">Confirmar extração</h2>

        <p style={{ fontSize: "0.875rem", color: "var(--muted, #6b7280)", marginBottom: "1rem" }}>
          {filename}
        </p>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem", marginBottom: "1rem" }}>
          <tbody>
            <tr>
              <td style={{ padding: "0.375rem 0", color: "var(--off-black)" }}>Extração base</td>
              <td style={{ padding: "0.375rem 0", color: "var(--muted, #6b7280)", textAlign: "center" }}>
                {pageCount} pág. × $0,0015
              </td>
              <td style={{ padding: "0.375rem 0", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                ${baseCost.toFixed(4)}
              </td>
            </tr>

            {isPdf && (
              <tr>
                <td style={{ padding: "0.375rem 0", color: "var(--off-black)" }}>Rasterização PDF</td>
                <td style={{ padding: "0.375rem 0" }} />
                <td style={{ padding: "0.375rem 0", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                  ${PDF_RASTERIZATION_COST.toFixed(4)}
                </td>
              </tr>
            )}

            {hasSchema && (
              <tr>
                <td style={{ padding: "0.375rem 0", color: "var(--off-black)" }}>Schema de output</td>
                <td style={{ padding: "0.375rem 0" }} />
                <td style={{ padding: "0.375rem 0", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                  ${SCHEMA_COST.toFixed(4)}
                </td>
              </tr>
            )}

            <tr>
              <td colSpan={3} style={{ padding: "0.25rem 0" }}>
                <hr style={{ border: "none", borderTop: "1px solid var(--border, #e5e7eb)", margin: 0 }} />
              </td>
            </tr>

            <tr>
              <td style={{ padding: "0.375rem 0", fontWeight: 600, color: "var(--off-black)" }}>Total</td>
              <td style={{ padding: "0.375rem 0" }} />
              <td style={{ padding: "0.375rem 0", textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                ${cost.toFixed(4)}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ fontSize: "0.875rem", display: "flex", flexDirection: "column", gap: "0.25rem", marginBottom: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--muted, #6b7280)" }}>Seu saldo:</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>${balance.toFixed(2)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--muted, #6b7280)" }}>Após extração:</span>
            <span
              style={{
                fontVariantNumeric: "tabular-nums",
                color: saldoApos < 0 ? "#dc2626" : "inherit",
                fontWeight: saldoApos < 0 ? 600 : "inherit",
              }}
            >
              ${saldoApos.toFixed(2)}
            </span>
          </div>
        </div>

        {insufficient && (
          <p className="admin-modal__error">
            Saldo insuficiente para realizar esta extração.
          </p>
        )}

        <div className="admin-modal__footer">
          <button className="admin-btn" onClick={onCancel} disabled={loading}>
            Cancelar
          </button>
          <button className="btn-primary" onClick={onConfirm} disabled={!canConfirm}>
            {loading ? "Processando..." : "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  )
}
