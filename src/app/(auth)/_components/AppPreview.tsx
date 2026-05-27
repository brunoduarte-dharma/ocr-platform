export default function AppPreview() {
  return (
    <div className="preview-outer">
      <div className="preview-window">
        <div className="preview-sidebar">
          <div className="preview-workspace">
            <div className="preview-avatar">D</div>
            <span className="preview-workspace-name">Dharma OCR</span>
            <span className="preview-chevron">⌄</span>
          </div>

          <div className="preview-nav">
            <div className="preview-nav-item preview-nav-item--active">
              <span className="preview-nav-icon">⌂</span>
              Home
            </div>

            <div className="preview-section-label">Playground</div>
            <div className="preview-nav-item">
              <span className="preview-nav-icon">◻</span>
              Smart OCR
            </div>
            <div className="preview-nav-item">
              <span className="preview-nav-icon">⊞</span>
              Extrator em Lote
            </div>
            <div className="preview-nav-item">
              <span className="preview-nav-icon">✓</span>
              Validador
            </div>

            <div className="preview-section-label">API</div>
            <div className="preview-nav-item">
              <span className="preview-nav-icon">◈</span>
              API Keys
            </div>
            <div className="preview-nav-item">
              <span className="preview-nav-icon">⇌</span>
              Webhooks
            </div>

            <div className="preview-section-label">Configurações</div>
            <div className="preview-nav-item preview-nav-item--disabled">
              <span className="preview-nav-icon">◎</span>
              Equipe
            </div>
            <div className="preview-nav-item preview-nav-item--disabled">
              <span className="preview-nav-icon">◇</span>
              Plano
            </div>
            <div className="preview-nav-item preview-nav-item--disabled">
              <span className="preview-nav-icon">⊕</span>
              Integrações
            </div>
          </div>
        </div>

        <div className="preview-main">
          <div className="preview-topbar">
            <span className="preview-topbar-title">Home</span>
          </div>
          <div className="preview-content">
            <div className="preview-stats-row">
              <div className="preview-stat">
                <div className="preview-stat-label">Documentos</div>
                <div className="preview-stat-value">248</div>
              </div>
              <div className="preview-stat">
                <div className="preview-stat-label">Precisão</div>
                <div className="preview-stat-value">99.1%</div>
              </div>
              <div className="preview-stat">
                <div className="preview-stat-label">API calls</div>
                <div className="preview-stat-value">1.2k</div>
              </div>
            </div>
            <div className="preview-upload-row">
              <div className="preview-upload-icon">↑</div>
              <div className="preview-upload-text">Arraste um documento</div>
              <div className="preview-upload-hint">PDF, PNG, JPG — até 20 MB</div>
            </div>
          </div>
        </div>
      </div>

      <div className="preview-partners">
        <span className="preview-partners-label">Confiado por equipes de</span>
        <div className="preview-partners-logos">
          <span>Bradesco</span>
          <span>Itaú</span>
          <span>TOTVS</span>
          <span>Serpro</span>
          <span>Stone</span>
        </div>
      </div>
    </div>
  );
}
