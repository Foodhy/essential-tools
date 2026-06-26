import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getImageWorker } from '../../lib/worker'
import type { ImageFormat } from '../../workers/image.worker'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

export default function ImageUpscale() {
  const [files, setFiles] = useState<File[]>([])
  const [factor, setFactor] = useState(2)
  const [format, setFormat] = useState<ImageFormat>('png')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ size: number; width: number; height: number } | null>(
    null,
  )

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setResult(null)
    setBusy(true)
    try {
      const out = await getImageWorker().upscale(file, factor, format)
      setResult({ size: out.size, width: out.width, height: out.height })
      const ext = format === 'jpeg' ? 'jpg' : format
      await saveBlob(out.blob, withExtension(file.name, `${factor}x.${ext}`))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upscale failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Enlarge Image"
      icon="🔍"
      description="Increase image dimensions with high-quality resampling."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="One image file" />

      {file && (
        <div className="mt-5 space-y-5">
          <div>
            <label className="text-sm text-gray-400">Scale factor</label>
            <div className="mt-2 flex gap-2">
              {[2, 3, 4].map((f) => (
                <button
                  key={f}
                  onClick={() => setFactor(f)}
                  className={`rounded-lg px-4 py-1.5 text-sm ${
                    factor === f
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {f}×
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400">Output format</label>
            <div className="mt-2 flex gap-2">
              {(['png', 'jpeg', 'webp'] as ImageFormat[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`rounded-lg px-4 py-1.5 text-sm ${
                    format === f
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {f === 'jpeg' ? 'JPG' : f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {result && (
        <p className="mt-4 text-sm text-green-400">
          Done — {result.width}×{result.height}, {formatBytes(result.size)}. Saved.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Enlarging…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Enlarge &amp; download
      </button>
    </ToolLayout>
  )
}
