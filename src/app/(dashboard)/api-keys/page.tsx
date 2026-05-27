export default function ApiKeysPage() {
  return (
    <div className="page-content">
      <h1 className="page-title">API Keys</h1>
      <p className="page-sub">Gerencie suas chaves de acesso à API do DharmaOCR.</p>
      <div className="empty-state">
        <p>Nenhuma API key criada ainda.</p>
        <button className="btn-primary">Criar API Key</button>
      </div>
    </div>
  );
}
