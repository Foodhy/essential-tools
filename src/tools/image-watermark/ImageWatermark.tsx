import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getImageWorker } from '../../lib/worker'
import type { ImageFormat } from '../../workers/image.worker'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

type Position = 'center' | 'tile' | 'bottom-right'

const POSITIONS: { value: Position; label: string }[] = [
  { value: 'center', label: 'Center' },
  { value: 'tile', label: 'Tile' },
  { value: 'bottom-right', label: 'Corner' },
]

export default function ImageWatermark() {
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState('© My Name')
  const [position, setPosition] = useState<Position>('center')
  const [opacity, setOpacity] = useState(0.35)
  const [scale, setScale] = useState(0.08)
  const [color, setColor] = useState('#ffffff')
  const [rotate, setRotate] = useState(-30)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ size: number } | null>(null)

  const file = files[0]

  function fmtFor(f: File): ImageFormat {
    return f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpeg'
  }

  async function run() {
    if (!file || !text.trim()) return
    setError('')
    setResult(null)
    setBusy(true)
    try {
      const format = fmtFor(file)
      const out = await getImageWorker().watermark(file, {
        text,
        scale,
        opacity,
        color,
        position,
        rotate: position === 'bottom-right' ? 0 : rotate,
        format,
        quality: 0.92,
      })
      setResult({ size: out.size })
      await saveBlob(out.blob, withExtension(file.name, `wm.${format === 'jpeg' ? 'jpg' : format}`))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Watermark failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Watermark Image"
      icon="🏷️"
      description="Stamp text over an image — center, tiled or in a corner."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="One image file" />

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
          <div>
            <label className="text-sm text-gray-400">Position</label>
            <div className="mt-2 flex gap-2">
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
              <label className="text-sm text-gray-400">Size: {Math.round(scale * 100)}%</label>
              <input
                type="range"
                min={0.03}
                max={0.25}
                step={0.01}
                value={scale}
                onChange={(e) => setScale(parseFloat(e.target.value))}
                className="mt-2 w-full accent-violet-500"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <label className="text-sm text-gray-400">Color</label>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
            />
            {position !== 'bottom-right' && (
              <div className="flex-1">
                <label className="text-sm text-gray-400">Angle: {rotate}°</label>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  value={rotate}
                  onChange={(e) => setRotate(parseInt(e.target.value, 10))}
                  className="mt-2 w-full accent-violet-500"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {result && (
        <p className="mt-4 text-sm text-green-400">Done — {formatBytes(result.size)}. Saved.</p>
      )}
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
