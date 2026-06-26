import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.replace('#', '').match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (!m) return null
  let h = m[1]
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)]
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="truncate font-mono text-sm text-gray-100">{value}</p>
      </div>
      <button
        onClick={() => navigator.clipboard.writeText(value)}
        className="shrink-0 rounded bg-white/10 px-2 py-1 text-xs text-gray-200 hover:bg-white/20"
      >
        Copy
      </button>
    </div>
  )
}

export default function ColorTool() {
  const [hex, setHex] = useState('#7c3aed')
  const rgb = hexToRgb(hex)

  return (
    <ToolLayout
      title="Color Converter"
      icon="🎨"
      description="Pick a color and copy it as HEX, RGB or HSL."
    >
      <div className="flex items-center gap-4">
        <input
          type="color"
          value={rgb ? hex : '#000000'}
          onChange={(e) => setHex(e.target.value)}
          className="h-16 w-16 cursor-pointer rounded-lg border border-white/15 bg-transparent"
        />
        <input
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          placeholder="#7c3aed"
          className="flex-1 rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-gray-100 outline-none focus:border-violet-400"
        />
      </div>

      {rgb ? (
        <div className="mt-4 space-y-2">
          <Row label="HEX" value={rgbToHex(...rgb)} />
          <Row label="RGB" value={`rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`} />
          <Row
            label="HSL"
            value={(() => {
              const [h, s, l] = rgbToHsl(...rgb)
              return `hsl(${h}, ${s}%, ${l}%)`
            })()}
          />
        </div>
      ) : (
        <p className="mt-4 text-sm text-amber-400">Enter a valid hex color (e.g. #7c3aed).</p>
      )}
    </ToolLayout>
  )
}
