import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getPdfWorker } from '../../lib/worker'
import { saveBlob, withExtension } from '../../lib/files'

type Position = 'bottom-center' | 'bottom-right' | 'top-right'

const POSITIONS: { value: Position; label: string }[] = [
  { value: 'bottom-center', label: 'Bottom center' },
  { value: 'bottom-right', label: 'Bottom right' },
  { value: 'top-right', label: 'Top right' },
]

export default function PdfPageNumbers() {
  const [files, setFiles] = useState<File[]>([])
  const [position, setPosition] = useState<Position>('bottom-center')
  const [start, setStart] = useState(1)
  const [size, setSize] = useState(12)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setDone(false)
    setBusy(true)
    try {
      const buf = await file.arrayBuffer()
      const bytes = await getPdfWorker().addPageNumbers(buf, { position, start, size })
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      await saveBlob(blob, withExtension(file.name, 'numbered.pdf'))
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add page numbers')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="Add Page Numbers" icon="🔢" description="Stamp page numbers onto a PDF.">
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {file && (
        <div className="mt-5 space-y-5">
          <div>
            <label className="text-sm text-gray-400">Position</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {POSITIONS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setPosition(p.value)}
                  className={`rounded-lg px-4 py-1.5 text-sm ${
                    position === p.value ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400">Start at</label>
              <input
                type="number"
                min={0}
                value={start}
                onChange={(e) => setStart(parseInt(e.target.value, 10) || 0)}
                className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400">Font size: {size}</label>
              <input
                type="range"
                min={8}
                max={24}
                value={size}
                onChange={(e) => setSize(parseInt(e.target.value, 10))}
                className="mt-2 w-full accent-violet-500"
              />
            </div>
          </div>
        </div>
      )}

      {done && <p className="mt-4 text-sm text-green-400">Done. Saved.</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Numbering…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Add numbers &amp; download
      </button>
    </ToolLayout>
  )
}
