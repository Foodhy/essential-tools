import { useState } from 'react'
import { zipSync, type Zippable } from 'fflate'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getImageWorker } from '../../lib/worker'
import type { ImageFormat } from '../../workers/image.worker'
import { downloadBlob, saveBlob, withExtension } from '../../lib/files'

const FORMATS: { value: ImageFormat; label: string }[] = [
  { value: 'webp', label: 'WebP' },
  { value: 'jpeg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
]

export default function BatchConvert() {
  const [files, setFiles] = useState<File[]>([])
  const [format, setFormat] = useState<ImageFormat>('webp')
  const [quality, setQuality] = useState(0.85)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [error, setError] = useState('')
  const [done, setDone] = useState<number | null>(null)

  async function run() {
    if (files.length === 0) return
    setError('')
    setDone(null)
    setBusy(true)
    setProgress(0)
    const ext = format === 'jpeg' ? 'jpg' : format
    try {
      const worker = getImageWorker()
      const entries: Zippable = {}
      const used = new Set<string>()
      for (let i = 0; i < files.length; i++) {
        const out = await worker.convert(files[i], { format, quality })
        // Unique name per output, preserving the original base name.
        let name = withExtension(files[i].name, ext)
        let n = 1
        while (used.has(name)) name = withExtension(files[i].name, `${n++}.${ext}`)
        used.add(name)
        entries[name] = new Uint8Array(await out.blob.arrayBuffer())
        setProgress((i + 1) / files.length)
      }

      if (files.length === 1) {
        const only = Object.entries(entries)[0]
        await saveBlob(new Blob([only[1] as BlobPart], { type: `image/${format}` }), only[0])
      } else {
        const zipped = zipSync(entries, { level: 0 })
        downloadBlob(new Blob([zipped as BlobPart], { type: 'application/zip' }), `converted-${ext}.zip`)
      }
      setDone(files.length)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Batch conversion failed')
    } finally {
      setBusy(false)
      setProgress(undefined)
    }
  }

  return (
    <ToolLayout
      title="Batch Convert Images"
      icon="🗃️"
      description="Convert many images at once to one format. Multiple files download as a ZIP."
    >
      <DropZone
        accept="image/*"
        multiple
        files={files}
        onFiles={setFiles}
        hint="Drop several images"
      />

      {files.length > 0 && (
        <div className="mt-5 space-y-5">
          <div>
            <label className="text-sm text-gray-400">Output format</label>
            <div className="mt-2 flex gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFormat(f.value)}
                  className={`rounded-lg px-4 py-1.5 text-sm ${
                    format === f.value ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          {format !== 'png' && (
            <div>
              <label className="text-sm text-gray-400">Quality: {Math.round(quality * 100)}%</label>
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

      {done !== null && (
        <p className="mt-4 text-sm text-green-400">
          Converted {done} image{done === 1 ? '' : 's'}. Saved.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label="Converting…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={files.length === 0 || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Convert {files.length || ''} &amp; download
      </button>
    </ToolLayout>
  )
}
