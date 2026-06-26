import { useState } from 'react'
import { zipSync, type Zippable } from 'fflate'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { renderPdfToImages } from '../../lib/pdfRender'
import { downloadBlob, saveBlob, withExtension } from '../../lib/files'

const SCALES = [
  { label: 'Screen (1×)', value: 1 },
  { label: 'High (2×)', value: 2 },
  { label: 'Print (3×)', value: 3 },
]

export default function PdfToImages() {
  const [files, setFiles] = useState<File[]>([])
  const [scale, setScale] = useState(2)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [error, setError] = useState('')

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setBusy(true)
    setProgress(0)
    try {
      const buf = await file.arrayBuffer()
      const pages = await renderPdfToImages(buf, scale, (done, total) =>
        setProgress(done / total),
      )
      const base = file.name.replace(/\.[^.]+$/, '')
      const pad = String(pages.length).length

      if (pages.length === 1) {
        await saveBlob(pages[0].blob, withExtension(file.name, 'png'))
      } else {
        // Zip the pages so the user gets one file.
        const entries: Zippable = {}
        for (const p of pages) {
          const name = `${base}-${String(p.index).padStart(pad, '0')}.png`
          entries[name] = new Uint8Array(await p.blob.arrayBuffer())
        }
        const zipped = zipSync(entries, { level: 0 }) // PNGs already compressed
        downloadBlob(new Blob([zipped as BlobPart], { type: 'application/zip' }), `${base}-pages.zip`)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to render PDF')
    } finally {
      setBusy(false)
      setProgress(undefined)
    }
  }

  return (
    <ToolLayout
      title="PDF → Images"
      icon="🖨️"
      description="Render each PDF page to a PNG. Multiple pages download as a ZIP."
    >
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {file && (
        <div className="mt-5">
          <label className="text-sm text-gray-400">Resolution</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {SCALES.map((s) => (
              <button
                key={s.value}
                onClick={() => setScale(s.value)}
                className={`rounded-lg px-4 py-1.5 text-sm ${
                  scale === s.value
                    ? 'bg-violet-600 text-white'
                    : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label="Rendering pages…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Render &amp; download
      </button>
    </ToolLayout>
  )
}
