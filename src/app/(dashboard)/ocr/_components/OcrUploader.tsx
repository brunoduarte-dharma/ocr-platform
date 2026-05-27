"use client"

import { useRef, useState, useCallback } from 'react'
import { calculateCost, OcrResponse } from '@/lib/ocr'
import { processDocument } from '@/app/ocr/actions'
import CostPreviewModal from './CostPreviewModal'
import OcrResult from './OcrResult'

interface OcrUploaderProps {
  balance: number
}

interface FileState {
  file: File
  pageCount: number
  isPdf: boolean
  countingPages: boolean
}

interface ResultState {
  filename: string
  pagesProcessed: number
  costUsd: number
  processedAt: string
  data: Record<string, unknown>
}

async function countPdfPages(file: File): Promise<number> {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
  GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()
  const buffer = await file.arrayBuffer()
  const pdf = await getDocument({ data: buffer }).promise
  return pdf.numPages
}

const ACCEPTED_MIME = ['application/pdf', 'image/png', 'image/jpeg']
const MAX_BYTES = 10 * 1024 * 1024

export default function OcrUploader({ balance }: OcrUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [fileState, setFileState] = useState<FileState | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [schemaMode, setSchemaMode] = useState(false)
  const [schema, setSchema] = useState('')
  const [schemaError, setSchemaError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [processError, setProcessError] = useState<string | null>(null)
  const [result, setResult] = useState<ResultState | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const hasSchema = schemaMode && schema.trim().length > 0

  const cost = fileState
    ? calculateCost(fileState.pageCount, fileState.isPdf, hasSchema)
    : 0

  async function handleFile(file: File) {
    setFileError(null)
    setProcessError(null)
    setResult(null)

    if (!ACCEPTED_MIME.includes(file.type)) {
      setFileError('Tipo não suportado. Envie PDF, PNG ou JPG.')
      setFileState(null)
      return
    }

    if (file.size > MAX_BYTES) {
      setFileError('Arquivo excede o limite de 10MB.')
      setFileState(null)
      return
    }

    const isPdf = file.type === 'application/pdf'

    if (isPdf) {
      setFileState({ file, pageCount: 1, isPdf, countingPages: true })
      try {
        const pageCount = await countPdfPages(file)
        setFileState({ file, pageCount, isPdf, countingPages: false })
      } catch {
        setFileState({ file, pageCount: 1, isPdf, countingPages: false })
      }
    } else {
      setFileState({ file, pageCount: 1, isPdf, countingPages: false })
    }
  }

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [])

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }

  const onDragLeave = () => setDragOver(false)

  function validateSchema(): boolean {
    if (!hasSchema) return true
    try {
      JSON.parse(schema)
      setSchemaError(null)
      return true
    } catch {
      setSchemaError('JSON inválido. Corrija antes de processar.')
      return false
    }
  }

  function handleProcessClick() {
    if (!validateSchema()) return
    setModalOpen(true)
  }

  async function handleConfirm() {
    if (!fileState) return
    setProcessing(true)
    setProcessError(null)

    const formData = new FormData()
    formData.append('file', fileState.file)
    if (hasSchema) formData.append('schema', schema)

    const res = await processDocument(formData)
    setProcessing(false)

    if (!res.ok) {
      setProcessError(res.error)
      setModalOpen(false)
      return
    }

    const ocrRes = res.result as OcrResponse
    setResult({
      filename: fileState.file.name,
      pagesProcessed: ocrRes.pagesProcessed,
      costUsd: ocrRes.costUsd,
      processedAt: new Date().toISOString(),
      data: ocrRes.raw,
    })
    setModalOpen(false)
  }

  const insufficientBalance = cost > 0 && balance < cost

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Upload area */}
      <div
        className="upload-area"
        style={dragOver ? { borderColor: 'var(--dharma-orange)', background: '#fff9f6' } : undefined}
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click() }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          style={{ display: 'none' }}
          onChange={onInputChange}
        />
        <div style={{ pointerEvents: 'none' }}>
          {fileState ? (
            <div>
              <strong style={{ color: 'var(--off-black)' }}>{fileState.file.name}</strong>
              {fileState.countingPages ? (
                <p className="upload-area__hint">Lendo PDF...</p>
              ) : (
                <p className="upload-area__hint">
                  {fileState.pageCount} {fileState.pageCount === 1 ? 'página' : 'páginas'} · custo estimado: USD {cost.toFixed(4)}
                </p>
              )}
            </div>
          ) : (
            <div>
              <p>Arraste um arquivo ou clique para selecionar</p>
              <p className="upload-area__hint">PDF, PNG ou JPG — máximo 10MB</p>
            </div>
          )}
        </div>
      </div>

      {fileError && (
        <p style={{ color: '#dc2626', fontSize: '0.875rem' }}>{fileError}</p>
      )}

      {/* Advanced schema mode */}
      <div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', color: 'var(--off-black)' }}>
          <input
            type="checkbox"
            checked={schemaMode}
            onChange={(e) => { setSchemaMode(e.target.checked); setSchemaError(null) }}
          />
          Modo avançado — extrair campos com schema JSON
        </label>

        {schemaMode && (
          <div style={{ marginTop: '0.75rem' }}>
            <textarea
              value={schema}
              onChange={(e) => { setSchema(e.target.value); setSchemaError(null) }}
              placeholder={'{\n  "properties": {\n    "nome": { "type": "string" }\n  }\n}'}
              rows={6}
              style={{
                width: '100%',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                padding: '0.75rem',
                border: schemaError ? '1.5px solid #dc2626' : '1.5px solid var(--border)',
                borderRadius: '8px',
                resize: 'vertical',
                background: '#fafafa',
              }}
            />
            {schemaError && (
              <p style={{ color: '#dc2626', fontSize: '0.8125rem', marginTop: '0.25rem' }}>{schemaError}</p>
            )}
          </div>
        )}
      </div>

      {/* Process button */}
      {fileState && !fileState.countingPages && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            className="btn-primary"
            onClick={handleProcessClick}
            disabled={insufficientBalance}
          >
            {insufficientBalance ? 'Saldo insuficiente' : 'Processar'}
          </button>
          {insufficientBalance && (
            <span style={{ fontSize: '0.875rem', color: '#dc2626' }}>
              Adicione créditos em <a href="/billing" style={{ color: 'var(--dharma-orange)' }}>Créditos</a>.
            </span>
          )}
        </div>
      )}

      {processError && (
        <p style={{ color: '#dc2626', fontSize: '0.875rem' }}>{processError}</p>
      )}

      {/* Result */}
      {result && (
        <OcrResult
          filename={result.filename}
          pagesProcessed={result.pagesProcessed}
          costUsd={result.costUsd}
          processedAt={result.processedAt}
          data={result.data}
        />
      )}

      {/* Modal */}
      <CostPreviewModal
        open={modalOpen}
        filename={fileState?.file.name ?? ''}
        pageCount={fileState?.pageCount ?? 1}
        isPdf={fileState?.isPdf ?? false}
        hasSchema={hasSchema}
        cost={cost}
        balance={balance}
        loading={processing}
        onConfirm={handleConfirm}
        onCancel={() => setModalOpen(false)}
      />
    </div>
  )
}
