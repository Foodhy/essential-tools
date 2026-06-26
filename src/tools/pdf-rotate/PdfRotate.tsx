import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getPdfWorker } from '../../lib/worker'
import { saveBlob, withExtension } from '../../lib/files'

export default function PdfRotate() {
  const [files, setFiles] = useState<File[]>([])
  const [delta, setDelta] = useState(90)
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
      const bytes = await getPdfWorker().rotatePages(buf, delta)
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      await saveBlob(blob, withExtension(file.name, 'rotated.pdf'))
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rotate failed')
    } finally {
      setBusy(false)
    }
  }

  const OPTIONS = [
    { value: 90, label: '↻ 90° right' },
    { value: 180, label: '↑↓ 180°' },
    { value: 270, label: '↺ 90° left' },
  ]

  return (
    <ToolLayout title="Rotate PDF" icon="🔃" description="Rotate every page of a PDF.">
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {file && (
        <div className="mt-5">
          <label className="text-sm text-gray-400">Rotation</label>
          <div className="mt-2 flex gap-2">
            {OPTIONS.map((o) => (
              <button
                key={o.value}
                onClick={() => setDelta(o.value)}
                className={`rounded-lg px-4 py-1.5 text-sm ${
                  delta === o.value
                    ? 'bg-violet-600 text-white'
                    : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {done && <p className="mt-4 text-sm text-green-400">Done. Saved.</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Rotating…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Rotate &amp; download
      </button>
    </ToolLayout>
  )
}
