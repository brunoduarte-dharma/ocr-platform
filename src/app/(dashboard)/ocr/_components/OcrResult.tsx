import JsonViewer from './JsonViewer'

interface OcrResultProps {
  filename: string
  pagesProcessed: number
  costUsd: number
  processedAt: string
  data: Record<string, unknown>
}

export default function OcrResult({ filename, pagesProcessed, costUsd, processedAt, data }: OcrResultProps) {
  const costFormatted = `USD ${costUsd.toFixed(4)}`
  const processedAtLocal = new Date(processedAt).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
        <div className="stat-card">
          <span className="stat-card__label">Arquivo</span>
          <span className="stat-card__value" style={{ fontSize: '0.875rem', wordBreak: 'break-all' }}>{filename}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Páginas</span>
          <span className="stat-card__value">{pagesProcessed}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Custo</span>
          <span className="stat-card__value">{costFormatted}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Processado em</span>
          <span className="stat-card__value">{processedAtLocal}</span>
        </div>
      </div>

      <JsonViewer data={data} />
    </div>
  )
}
