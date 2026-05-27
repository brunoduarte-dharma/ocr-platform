import OcrComparisonTool from './_components/OcrComparisonTool'

export default function CompararPage() {
  return (
    <div style={{ padding: '48px 56px', width: '100%', boxSizing: 'border-box' }}>
      <h1 className="page-title">Comparar OCR</h1>
      <p className="page-sub">Compare o DharmaOCR com outros serviços lado a lado.</p>
      <OcrComparisonTool />
    </div>
  )
}
