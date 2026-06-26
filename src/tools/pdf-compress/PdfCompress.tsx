import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { PDFDocument } from 'pdf-lib'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

const LEVELS = [
  { label: 'Light', quality: 0.8, scale: 2 },
  { label: 'Balanced', quality: 0.6, scale: 1.5 },
  { label: 'Strong', quality: 0.4, scale: 1 },
]

export default function PdfCompress() {
  const [files, setFiles] = useState<File[]>([])
  const [level, setLevel] = useState(1)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ before: number; after: number } | null>(null)

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setResult(null)
    setBusy(true)
    setProgress(0)
    try {
      const { quality, scale } = LEVELS[level]
      const pdfjs = await import('pdfjs-dist')
      const buf = await file.arrayBuffer()
      const doc = await pdfjs.getDocument({ data: buf }).promise
      const out = await PDFDocument.create()

      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const base = page.getViewport({ scale: 1 }) // page size in PDF points
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d')!
        // White background — flatten any transparency before JPEG encoding.
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: ctx, viewport }).promise
        page.cleanup()
        const jpegBlob = await new Promise<Blob | null>((r) =>
          canvas.toBlob(r, 'image/jpeg', quality),
        )
        if (!jpegBlob) continue
        const img = await out.embedJpg(await jpegBlob.arrayBuffer())
        const p = out.addPage([base.width, base.height])
        p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height })
        setProgress(i / doc.numPages)
      }
      await doc.destroy()

      const bytes = await out.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      setResult({ before: file.size, after: blob.size })
      await saveBlob(blob, withExtension(file.name, 'compressed.pdf'))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Compression failed')
    } finally {
      setBusy(false)
      setProgress(undefined)
    }
  }

  const saved = result ? Math.round((1 - result.after / result.before) * 100) : 0

  return (
    <ToolLayout
      title="Compress PDF"
      icon="🗜️"
      description="Shrink a PDF by re-rendering pages as compressed images. Best for scanned or image-heavy PDFs."
    >
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {file && (
        <div className="mt-5">
          <label className="text-sm text-gray-400">Compression</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {LEVELS.map((l, i) => (
              <button
                key={l.label}
                onClick={() => setLevel(i)}
                className={`rounded-lg px-4 py-1.5 text-sm ${
                  level === i ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Note: text becomes part of the page image (no longer selectable).
          </p>
        </div>
      )}

      {result && (
        <p className="mt-4 text-sm text-green-400">
          {formatBytes(result.before)} → {formatBytes(result.after)}{' '}
          {saved > 0 ? `(${saved}% smaller)` : '(no reduction — already optimized)'}. Saved.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label="Compressing…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Compress &amp; download
      </button>
    </ToolLayout>
  )
}
