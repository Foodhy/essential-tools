import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getPdfWorker } from '../../lib/worker'
import { saveBlob } from '../../lib/files'

export default function PdfMerge() {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= files.length) return
    const next = [...files]
    ;[next[i], next[j]] = [next[j], next[i]]
    setFiles(next)
  }

  async function run() {
    setError('')
    setBusy(true)
    try {
      const buffers = await Promise.all(files.map((f) => f.arrayBuffer()))
      const bytes = await getPdfWorker().merge(buffers)
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      await saveBlob(blob, 'merged.pdf')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to merge PDFs')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Merge PDF"
      icon="📑"
      description="Combine multiple PDFs into one. Reorder before merging."
    >
      <DropZone
        accept="application/pdf"
        multiple
        files={files}
        onFiles={setFiles}
        hint="Add two or more PDF files"
      />

      {files.length > 1 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-gray-400">Order:</p>
          {files.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm"
            >
              <span className="truncate text-gray-200">
                {i + 1}. {f.name}
              </span>
              <span className="flex gap-1">
                <button
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="rounded px-2 py-0.5 hover:bg-white/10 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === files.length - 1}
                  className="rounded px-2 py-0.5 hover:bg-white/10 disabled:opacity-30"
                >
                  ↓
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Merging…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={files.length < 2 || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Merge &amp; download
      </button>
    </ToolLayout>
  )
}
