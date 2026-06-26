import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getImageWorker } from '../../lib/worker'
import type { ImageFormat } from '../../workers/image.worker'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

const FORMATS: { value: ImageFormat; label: string }[] = [
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPG' },
  { value: 'webp', label: 'WebP' },
]

export default function ImageConvert() {
  const [files, setFiles] = useState<File[]>([])
  const [format, setFormat] = useState<ImageFormat>('webp')
  const [quality, setQuality] = useState(0.9)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ size: number } | null>(null)

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setResult(null)
    setBusy(true)
    try {
      const out = await getImageWorker().convert(file, { format, quality })
      setResult({ size: out.size })
      const ext = format === 'jpeg' ? 'jpg' : format
      await saveBlob(out.blob, withExtension(file.name, ext))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Convert Image"
      icon="🖼️"
      description="Change image format between PNG, JPG and WebP."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="One image file" />

      {file && (
        <div className="mt-5 space-y-5">
          <div>
            <label className="text-sm text-gray-400">Output format</label>
            <div className="mt-2 flex gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFormat(f.value)}
                  className={`rounded-lg px-4 py-1.5 text-sm ${
                    format === f.value
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {format !== 'png' && (
            <div>
              <label className="text-sm text-gray-400">
                Quality: {Math.round(quality * 100)}%
              </label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="mt-2 w-full accent-violet-500"
              />
            </div>
          )}
        </div>
      )}

      {result && (
        <p className="mt-4 text-sm text-green-400">
          Done — {formatBytes(result.size)}. Saved.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Converting…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Convert &amp; download
      </button>
    </ToolLayout>
  )
}
