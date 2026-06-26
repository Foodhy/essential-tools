import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getPdfWorker } from '../../lib/worker'
import { saveBlob } from '../../lib/files'

/** Normalize any image to PNG/JPEG bytes pdf-lib can embed. */
async function toEmbeddable(file: File): Promise<{ bytes: ArrayBuffer; type: string }> {
  if (file.type === 'image/png' || file.type === 'image/jpeg') {
    return { bytes: await file.arrayBuffer(), type: file.type }
  }
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.92))
  if (!blob) throw new Error(`Could not read ${file.name}`)
  return { bytes: await blob.arrayBuffer(), type: 'image/jpeg' }
}

export default function ImagesToPdf() {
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
      const images = await Promise.all(files.map(toEmbeddable))
      const bytes = await getPdfWorker().imagesToPdf(images)
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      await saveBlob(blob, 'images.pdf')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to build PDF')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Images → PDF"
      icon="📚"
      description="Combine images into a single PDF, one image per page."
    >
      <DropZone accept="image/*" multiple files={files} onFiles={setFiles} hint="Add images" />

      {files.length > 1 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-gray-400">Page order:</p>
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
          <ProgressBar label="Building PDF…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={files.length === 0 || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Create PDF &amp; download
      </button>
    </ToolLayout>
  )
}
