import { useEffect, useRef, useState } from 'react'
import JsBarcode from 'jsbarcode'
import ToolLayout from '../../components/ToolLayout'
import { downloadBlob } from '../../lib/files'

const FORMATS = ['CODE128', 'CODE39', 'EAN13', 'UPC', 'ITF14'] as const
type Format = (typeof FORMATS)[number]

export default function Barcode() {
  const [text, setText] = useState('012345678905')
  const [format, setFormat] = useState<Format>('CODE128')
  const svgRef = useRef<SVGSVGElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    if (!text.trim()) {
      svg.innerHTML = ''
      setError('')
      return
    }
    try {
      JsBarcode(svg, text, { format, displayValue: true, margin: 10, width: 2, height: 80 })
      setError('')
    } catch {
      svg.innerHTML = ''
      setError(`"${text}" isn't valid for ${format}.`)
    }
  }, [text, format])

  function downloadSvg() {
    const svg = svgRef.current
    if (!svg || error || !text.trim()) return
    const data = new XMLSerializer().serializeToString(svg)
    downloadBlob(new Blob([data], { type: 'image/svg+xml' }), `barcode-${text}.svg`)
  }

  function downloadPng() {
    const svg = svgRef.current
    if (!svg || error || !text.trim()) return
    const data = new XMLSerializer().serializeToString(svg)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width || 300
      canvas.height = img.height || 120
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((b) => b && downloadBlob(b, `barcode-${text}.png`), 'image/png')
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(data)))
  }

  return (
    <ToolLayout title="Barcode Generator" icon="📊" description="Make 1D barcodes (CODE128, EAN, UPC…).">
      <div className="space-y-4">
        <div>
          <label className="text-sm text-gray-400">Value</label>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-gray-100 outline-none focus:border-violet-400"
          />
        </div>
        <div>
          <label className="text-sm text-gray-400">Format</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <button
                key={f}
                onClick={() => setFormat(f)}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  format === f ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-amber-400">{error}</p>}

      <div className="mt-6 flex justify-center rounded-lg bg-white p-4">
        <svg ref={svgRef} />
      </div>

      <div className="mt-6 flex gap-2">
        <button
          onClick={downloadPng}
          disabled={!!error || !text.trim()}
          className="flex-1 rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:opacity-40"
        >
          Download PNG
        </button>
        <button
          onClick={downloadSvg}
          disabled={!!error || !text.trim()}
          className="flex-1 rounded-lg border border-white/15 bg-white/5 py-2.5 font-medium text-gray-200 hover:bg-white/10 disabled:opacity-40"
        >
          Download SVG
        </button>
      </div>
    </ToolLayout>
  )
}
