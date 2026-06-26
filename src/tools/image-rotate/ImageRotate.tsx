import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getImageWorker } from '../../lib/worker'
import type { ImageFormat } from '../../workers/image.worker'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

export default function ImageRotate() {
  const [files, setFiles] = useState<File[]>([])
  const [degrees, setDegrees] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ size: number } | null>(null)
  const [url, setUrl] = useState('')

  const file = files[0]

  useEffect(() => {
    if (!file) {
      setUrl('')
      return
    }
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  /** Keep PNG transparent; everything else stays JPEG-friendly. */
  function fmtFor(f: File): ImageFormat {
    return f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpeg'
  }

  async function run() {
    if (!file) return
    setError('')
    setResult(null)
    setBusy(true)
    try {
      const format = fmtFor(file)
      const out = await getImageWorker().rotate(file, {
        degrees,
        flipH,
        flipV,
        format,
        quality: 0.92,
      })
      setResult({ size: out.size })
      await saveBlob(out.blob, withExtension(file.name, format === 'jpeg' ? 'jpg' : format))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rotate failed')
    } finally {
      setBusy(false)
    }
  }

  const transform = `rotate(${degrees}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`

  return (
    <ToolLayout
      title="Rotate / Flip Image"
      icon="🔁"
      description="Rotate by 90° steps or mirror an image. Live preview."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="One image file" preview={false} />

      {file && (
        <div className="mt-5 space-y-5">
          <div className="flex justify-center overflow-hidden rounded-lg border border-white/10 bg-black/30 p-4">
            <img
              src={url}
              alt="preview"
              style={{ transform }}
              className="max-h-64 w-auto transition-transform"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setDegrees((d) => (d + 270) % 360)}
              className="rounded-lg bg-white/5 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/10"
            >
              ↺ 90° left
            </button>
            <button
              onClick={() => setDegrees((d) => (d + 90) % 360)}
              className="rounded-lg bg-white/5 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/10"
            >
              ↻ 90° right
            </button>
            <button
              onClick={() => setFlipH((v) => !v)}
              className={`rounded-lg px-4 py-1.5 text-sm ${flipH ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-200 hover:bg-white/10'}`}
            >
              ⇄ Flip H
            </button>
            <button
              onClick={() => setFlipV((v) => !v)}
              className={`rounded-lg px-4 py-1.5 text-sm ${flipV ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-200 hover:bg-white/10'}`}
            >
              ⇅ Flip V
            </button>
            <span className="ml-auto self-center text-sm text-gray-500">{degrees}°</span>
          </div>
        </div>
      )}

      {result && (
        <p className="mt-4 text-sm text-green-400">Done — {formatBytes(result.size)}. Saved.</p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Rotating…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy || (degrees === 0 && !flipH && !flipV)}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Apply &amp; download
      </button>
    </ToolLayout>
  )
}
