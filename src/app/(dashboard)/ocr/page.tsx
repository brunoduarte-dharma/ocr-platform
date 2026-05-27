import OcrUploader from './_components/OcrUploader'

// TODO B-002: substituir pelo saldo USD real quando migração de billing estiver pronta
async function getBalanceUsd(): Promise<number> {
  return 9999
}

export default async function OcrPage() {
  const balance = await getBalanceUsd()

  return (
    <div className="page-content">
      <h1 className="page-title">Testar OCR</h1>
      <p className="page-sub">Faça upload de um documento e veja o resultado em tempo real.</p>
      <OcrUploader balance={balance} />
    </div>
  )
}
