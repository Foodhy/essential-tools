import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getPdfWorker } from '../../lib/worker'
import { saveBlob, withExtension } from '../../lib/files'

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export default function PdfWatermark() {
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState('CONFIDENTIAL')
  const [opacity, setOpacity] = useState(0.25)
  const [size, setSize] = useState(50)
  const [color, setColor] = useState('#ff0000')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const file = files[0]

  async function run() {
    if (!file || !text.trim()) return
    setError('')
    setDone(false)
    setBusy(true)
    try {
      const buf = await file.arrayBuffer()
      const bytes = await getPdfWorker().watermark(buf, {
        text,
        opacity,
        size,
        color: hexToRgb(color),
      })
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      await saveBlob(blob, withExtension(file.name, 'watermarked.pdf'))
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Watermark failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="Watermark PDF" icon="🏷️" description="Stamp diagonal text on every page.">
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {file && (
        <div className="mt-5 space-y-5">
          <div>
            <label className="text-sm text-gray-400">Watermark text</label>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400">Opacity: {Math.round(opacity * 100)}%</label>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(parseFloat(e.target.value))}
                className="mt-2 w-full accent-violet-500"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400">Font size: {size}</label>
              <input
                type="range"
                min={20}
                max={120}
                value={size}
                onChange={(e) => setSize(parseInt(e.target.value, 10))}
                className="mt-2 w-full accent-violet-500"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm text-gray-400">Color</label>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
            />
          </div>
        </div>
      )}

      {done && <p className="mt-4 text-sm text-green-400">Done. Saved.</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Stamping…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy || !text.trim()}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Apply &amp; download
      </button>
    </ToolLayout>
  )
}
