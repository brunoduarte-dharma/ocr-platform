"use client"

import { useState, useRef, useCallback, useEffect } from 'react'
import { compareDharmaOcr, PageResult } from '../actions'

const SERVICES = [
  { id: 'dharma',    label: 'Dharma OCR',    color: '#7c3aed', tagBg: '#ede9fe', real: true  },
  // TODO: implementar integração Google Vision API
  { id: 'google',    label: 'Google Vision',  color: '#16a34a', tagBg: '#dcfce7', real: false },
  // TODO: implementar integração AWS Textract
  { id: 'textract',  label: 'AWS Textract',   color: '#ea580c', tagBg: '#ffedd5', real: false },
  // TODO: implementar integração Tesseract (self-hosted ou API)
  { id: 'tesseract', label: 'Tesseract',      color: '#0284c7', tagBg: '#e0f2fe', real: false },
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PdfDoc = any

export default function OcrComparisonTool() {
  const [selected, setSelected]       = useState(new Set(SERVICES.map(s => s.id)))
  const [file, setFile]               = useState<File | null>(null)
  const [pageCount, setPageCount]     = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [dragOver, setDragOver]       = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [expanded, setExpanded]       = useState(false)

  // pageResults[pageNum][serviceId] = text | null
  const [pageResults, setPageResults] = useState<Record<number, Record<string, string | null>>>({})
  const [loading, setLoading]         = useState<Record<string, boolean>>({})
  const [compared, setCompared]       = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef  = useRef<HTMLInputElement>(null)
  const pdfDocRef = useRef<PdfDoc>(null)

  async function renderPage(doc: PdfDoc, pageNum: number, canvas: HTMLCanvasElement, scale = 1) {
    const page      = await doc.getPage(pageNum)
    const container = canvas.parentElement
    const maxW      = (container?.clientWidth ?? 700) - 32
    const vp        = page.getViewport({ scale: 1 })
    const s         = scale > 1 ? scale : Math.min(maxW / vp.width, 1.8)
    const scaled    = page.getViewport({ scale: s })
    canvas.width    = scaled.width
    canvas.height   = scaled.height
    await page.render({ canvasContext: canvas.getContext('2d')!, viewport: scaled }).promise
  }

  async function loadPdf(f: File) {
    const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
    GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString()
    const buffer  = await f.arrayBuffer()
    const doc     = await getDocument({ data: buffer }).promise
    pdfDocRef.current = doc
    setPageCount(doc.numPages)
    setCurrentPage(1)
    if (canvasRef.current) await renderPage(doc, 1, canvasRef.current)
  }

  useEffect(() => {
    if (pdfDocRef.current && canvasRef.current) {
      renderPage(pdfDocRef.current, currentPage, canvasRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage])

  async function handleFile(f: File) {
    if (f.type !== 'application/pdf') return
    setFile(f)
    setPageResults({})
    setLoading({})
    setCompared(false)
    await loadPdf(f)
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleCompare() {
    if (!file || selected.size === 0) return

    const init: Record<string, boolean> = {}
    selected.forEach(id => { init[id] = true })
    setLoading(init)
    setPageResults({})
    setCompared(false)

    const formData = new FormData()
    formData.append('file', file)

    await Promise.all([...selected].map(async (id) => {
      const svc = SERVICES.find(s => s.id === id)!
      if (svc.real) {
        const res = await compareDharmaOcr(formData)
        if (res.ok) {
          // Store text for each page
          const byPage: Record<number, Record<string, string | null>> = {}
          res.pages.forEach((p: PageResult, i: number) => {
            byPage[i + 1] = { [id]: p.text }
          })
          setPageResults(prev => {
            const next = { ...prev }
            Object.entries(byPage).forEach(([pg, data]) => {
              next[Number(pg)] = { ...(next[Number(pg)] ?? {}), ...data }
            })
            return next
          })
        } else {
          // Mark all pages as error
          setPageResults(prev => {
            const next = { ...prev }
            for (let pg = 1; pg <= (pageCount || 1); pg++) {
              next[pg] = { ...(next[pg] ?? {}), [id]: null }
            }
            return next
          })
        }
      }
      setLoading(prev => ({ ...prev, [id]: false }))
    }))

    setCompared(true)
  }

  const toggleService = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const cardHeight = expanded ? 480 : 260
  const currentResults = pageResults[currentPage] ?? {}
  const isProcessing = Object.values(loading).some(Boolean)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Top row: sidebar + preview ───────────────── */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'stretch' }}>

        {/* Sidebar */}
        <div style={{ width: 260, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Service selection */}
          <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--off-black)', marginBottom: 12 }}>
              Selecionar Serviços
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {SERVICES.map(svc => (
                <label key={svc.id} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={selected.has(svc.id)}
                    onChange={() => toggleService(svc.id)}
                    style={{ accentColor: svc.color, width: 15, height: 15, cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 600, color: svc.color, background: svc.tagBg, padding: '2px 10px', borderRadius: 99 }}>
                    {svc.label}
                  </span>
                </label>
              ))}
            </div>
            <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 12 }}>
              Selecione pelo menos um serviço • {selected.size} selecionado{selected.size !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Upload */}
          <div
            style={{
              border: `2px dashed ${dragOver ? 'var(--dharma-orange)' : 'var(--border)'}`,
              borderRadius: 12, padding: '24px 16px', textAlign: 'center',
              background: dragOver ? '#fff9f6' : '#fff', cursor: 'pointer',
              transition: 'border-color 0.15s, background 0.15s', flex: 1,
            }}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef} type="file" accept=".pdf" style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
            />
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12l4-4 4 4" />
              </svg>
            </div>
            <p style={{ fontSize: 13, color: 'var(--off-black)', fontWeight: 500, marginBottom: 4 }}>
              {file ? file.name : 'Arraste e solte seu arquivo PDF aqui'}
            </p>
            {!file && <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>ou</p>}
            <button
              type="button"
              style={{ background: 'var(--off-black)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', marginBottom: 8 }}
              onClick={e => { e.stopPropagation(); inputRef.current?.click() }}
            >
              {file ? 'Trocar Arquivo' : 'Selecione um Arquivo'}
            </button>
            <p style={{ fontSize: 11, color: '#9ca3af' }}>PDF (máx. 500 MB) • Até 100 páginas</p>
          </div>

          {/* Compare button */}
          {file && (
            <button
              className="btn-primary"
              onClick={handleCompare}
              disabled={selected.size === 0 || isProcessing}
              style={{ width: '100%', padding: 12 }}
            >
              {isProcessing ? 'Processando...' : 'Comparar'}
            </button>
          )}
        </div>

        {/* Preview */}
        <div style={{
          flex: 1, minWidth: 0, minHeight: 0,
          background: file ? '#1a1a1a' : '#fff',
          border: file ? 'none' : '1px solid var(--border)',
          borderRadius: 12, overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: `1px solid ${file ? '#2a2a2a' : 'var(--border)'}` }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: file ? '#e5e7eb' : 'var(--off-black)' }}>
              Preview{pageCount > 0 ? ` — Página ${currentPage} de ${pageCount}` : ''}
            </span>
            {pageCount > 1 && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                  style={{ background: '#2a2a2a', border: 'none', color: '#e5e7eb', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 13 }}>←</button>
                <button onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))} disabled={currentPage === pageCount}
                  style={{ background: '#2a2a2a', border: 'none', color: '#e5e7eb', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 13 }}>→</button>
              </div>
            )}
          </div>
          <div style={{ flex: 1, padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {file ? (
              <div onClick={() => setPreviewOpen(true)} style={{ cursor: 'zoom-in', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }} title="Clique para ampliar">
                <canvas ref={canvasRef} style={{ maxHeight: '100%', maxWidth: '100%', borderRadius: 4, boxShadow: '0 4px 24px rgba(0,0,0,0.5)' }} />
                <div style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.55)', borderRadius: 6, padding: '3px 8px', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                  <span style={{ fontSize: 10, color: '#fff', fontWeight: 600 }}>Ampliar</span>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                <p style={{ color: '#9ca3af', fontSize: 14 }}>Nenhum arquivo selecionado</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Results grid (full width, below) ─────────── */}
      {compared && selected.size > 0 && (
        <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--off-black)' }}>
              Resultados — Página {currentPage}
            </span>
            <button
              onClick={() => setExpanded(e => !e)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: '1.5px solid var(--border)', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, color: 'var(--off-black)', cursor: 'pointer' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
              {expanded ? 'Recolher' : 'Ampliar'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${selected.size}, 1fr)` }}>
            {SERVICES.filter(s => selected.has(s.id)).map((svc, idx, arr) => {
              const text      = currentResults[svc.id]
              const isLoading = loading[svc.id]
              return (
                <div key={svc.id} style={{ borderRight: idx < arr.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ padding: '8px 14px', borderBottom: `2px solid ${svc.color}`, background: svc.tagBg }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: svc.color }}>{svc.label}</span>
                    {!svc.real && (
                      <span style={{ fontSize: 10, fontWeight: 600, color: '#9ca3af', marginLeft: 6, background: '#f3f4f6', padding: '1px 6px', borderRadius: 99 }}>
                        Em breve
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '12px 14px', height: cardHeight, overflowY: 'auto', fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.6, color: 'var(--off-black)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {isLoading ? (
                      <span style={{ color: '#9ca3af' }}>Processando...</span>
                    ) : !svc.real ? (
                      <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Comparação indisponível</span>
                    ) : text !== undefined && text !== null ? (
                      text
                    ) : text === null ? (
                      <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Sem conteúdo extraído nesta página</span>
                    ) : (
                      <span style={{ color: '#9ca3af' }}>—</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal de preview ampliado */}
      {previewOpen && (
        <div onClick={() => setPreviewOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out' }}>
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}>
            <canvas
              ref={node => {
                if (node && pdfDocRef.current) {
                  renderPage(pdfDocRef.current, currentPage, node, 2)
                }
              }}
              style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: 8, display: 'block', boxShadow: '0 8px 64px rgba(0,0,0,0.8)' }}
            />
            <button
              onClick={() => setPreviewOpen(false)}
              style={{ position: 'absolute', top: -16, right: -16, width: 32, height: 32, borderRadius: '50%', background: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
