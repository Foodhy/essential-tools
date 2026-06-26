import { useEffect, useState } from 'react'
import jsQR from 'jsqr'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'

export default function QrRead() {
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const file = files[0]

  useEffect(() => {
    setText(null)
    setError('')
    setCopied(false)
    if (!file) return
    let cancelled = false
    ;(async () => {
      try {
        const bitmap = await createImageBitmap(file)
        const canvas = document.createElement('canvas')
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(bitmap, 0, 0)
        bitmap.close()
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(data.data, data.width, data.height)
        if (cancelled) return
        if (code?.data) setText(code.data)
        else setError('No QR code found in this image.')
      } catch {
        if (!cancelled) setError('Could not read this image.')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [file])

  const isUrl = text != null && /^https?:\/\//i.test(text.trim())

  return (
    <ToolLayout
      title="QR Code Reader"
      icon="📷"
      description="Decode a QR code from an image — fully offline."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="An image containing a QR code" />

      {error && <p className="mt-4 text-sm text-amber-400">{error}</p>}

      {text != null && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">Decoded content</label>
            <button
              onClick={() => {
                navigator.clipboard.writeText(text)
                setCopied(true)
              }}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
            {text}
          </pre>
          {isUrl && (
            <a
              href={text}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm text-violet-300 hover:underline"
            >
              Open link ↗
            </a>
          )}
        </div>
      )}
    </ToolLayout>
  )
}
