import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import ToolLayout from '../../components/ToolLayout'
import { downloadBlob } from '../../lib/files'

export default function QrGenerate() {
  const [text, setText] = useState('')
  const [size, setSize] = useState(512)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!text.trim()) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    QRCode.toCanvas(
      canvas,
      text,
      { width: size, margin: 2, color: { dark: '#000000', light: '#ffffff' } },
      (err) => setError(err ? 'Text too long for a QR code' : ''),
    )
  }, [text, size])

  function download() {
    const canvas = canvasRef.current
    if (!canvas || !text.trim()) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'qrcode.png')
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="QR Code Generator"
      icon="🔳"
      description="Turn text, a URL, or any data into a QR code PNG."
    >
      <label className="text-sm text-gray-400">Text or URL</label>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="https://example.com"
        className="mt-2 w-full resize-none rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
      />

      <div className="mt-4">
        <label className="text-sm text-gray-400">Size: {size}px</label>
        <input
          type="range"
          min={128}
          max={1024}
          step={32}
          value={size}
          onChange={(e) => setSize(parseInt(e.target.value, 10))}
          className="mt-2 w-full accent-violet-500"
        />
      </div>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      <div className="mt-6 flex justify-center">
        <canvas
          ref={canvasRef}
          className={`rounded-lg bg-white ${text.trim() ? '' : 'hidden'}`}
        />
        {!text.trim() && (
          <div className="flex h-48 w-48 items-center justify-center rounded-lg border border-dashed border-white/15 text-gray-600">
            Preview
          </div>
        )}
      </div>

      <button
        onClick={download}
        disabled={!text.trim() || !!error}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Download PNG
      </button>
    </ToolLayout>
  )
}
