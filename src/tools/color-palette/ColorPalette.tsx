import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'

interface Swatch {
  hex: string
  count: number
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0')

/** Build a palette by bucketing pixels into a coarse RGB grid and ranking buckets. */
function extractPalette(data: Uint8ClampedArray, max = 8): Swatch[] {
  const buckets = new Map<number, { r: number; g: number; b: number; n: number }>()
  // Quantize to 4 bits/channel (16 levels) for grouping; average the real values.
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a < 128) continue // skip transparent
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const e = buckets.get(key)
    if (e) {
      e.r += r
      e.g += g
      e.b += b
      e.n++
    } else buckets.set(key, { r, g, b, n: 1 })
  }
  return [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, max)
    .map((e) => ({
      hex: `#${hex2(Math.round(e.r / e.n))}${hex2(Math.round(e.g / e.n))}${hex2(Math.round(e.b / e.n))}`,
      count: e.n,
    }))
}

export default function ColorPalette() {
  const [files, setFiles] = useState<File[]>([])
  const [palette, setPalette] = useState<Swatch[]>([])
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')

  const file = files[0]

  useEffect(() => {
    setPalette([])
    setError('')
    if (!file) return
    let cancelled = false
    ;(async () => {
      try {
        const bitmap = await createImageBitmap(file)
        // Downscale for speed; palette is unaffected by resolution.
        const scale = Math.min(1, 200 / Math.max(bitmap.width, bitmap.height))
        const w = Math.max(1, Math.round(bitmap.width * scale))
        const h = Math.max(1, Math.round(bitmap.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(bitmap, 0, 0, w, h)
        bitmap.close()
        const data = ctx.getImageData(0, 0, w, h).data
        if (!cancelled) setPalette(extractPalette(data))
      } catch {
        if (!cancelled) setError('Could not read this image')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [file])

  const total = palette.reduce((s, p) => s + p.count, 0)

  return (
    <ToolLayout
      title="Color Palette"
      icon="🎨"
      description="Pull the dominant colors out of an image. Click a swatch to copy its hex."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="One image file" />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {palette.length > 0 && (
        <div className="mt-5">
          <div className="flex h-12 overflow-hidden rounded-lg">
            {palette.map((p) => (
              <div key={p.hex} style={{ background: p.hex, flex: p.count }} title={p.hex} />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {palette.map((p) => (
              <button
                key={p.hex}
                onClick={() => {
                  navigator.clipboard.writeText(p.hex)
                  setCopied(p.hex)
                }}
                className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-left hover:bg-white/10"
              >
                <span
                  className="h-6 w-6 shrink-0 rounded border border-white/20"
                  style={{ background: p.hex }}
                />
                <span className="min-w-0">
                  <span className="block font-mono text-sm text-gray-100">{p.hex}</span>
                  <span className="block text-xs text-gray-500">
                    {copied === p.hex ? 'Copied ✓' : `${Math.round((p.count / total) * 100)}%`}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </ToolLayout>
  )
}
