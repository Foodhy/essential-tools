import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getImageWorker } from '../../lib/worker'
import type { ImageFormat } from '../../workers/image.worker'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

/** Selection rectangle in fractions (0..1) of the displayed image. */
interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export default function ImageCrop() {
  const [files, setFiles] = useState<File[]>([])
  const [url, setUrl] = useState('')
  const [rect, setRect] = useState<Rect | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ size: number } | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)

  const file = files[0]

  useEffect(() => {
    if (!file) {
      setUrl('')
      setRect(null)
      return
    }
    const u = URL.createObjectURL(file)
    setUrl(u)
    setRect(null)
    setResult(null)
    return () => URL.revokeObjectURL(u)
  }, [file])

  /** Pointer position as a fraction (0..1) within the image box. */
  function frac(e: React.PointerEvent): { x: number; y: number } {
    const box = imgRef.current!.getBoundingClientRect()
    return {
      x: Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (e.clientY - box.top) / box.height)),
    }
  }

  function onDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = frac(e)
    setRect({ ...drag.current, w: 0, h: 0 })
  }
  function onMove(e: React.PointerEvent) {
    if (!drag.current) return
    const p = frac(e)
    const s = drag.current
    setRect({
      x: Math.min(s.x, p.x),
      y: Math.min(s.y, p.y),
      w: Math.abs(p.x - s.x),
      h: Math.abs(p.y - s.y),
    })
  }
  function onUp() {
    drag.current = null
  }

  function fmtFor(f: File): ImageFormat {
    return f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpeg'
  }

  async function run() {
    if (!file || !rect || rect.w < 0.01 || rect.h < 0.01) return
    setError('')
    setResult(null)
    setBusy(true)
    try {
      const format = fmtFor(file)
      const out = await getImageWorker().crop(file, rect, format, 0.92)
      setResult({ size: out.size })
      await saveBlob(out.blob, withExtension(file.name, `crop.${format === 'jpeg' ? 'jpg' : format}`))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Crop failed')
    } finally {
      setBusy(false)
    }
  }

  const hasSel = rect && rect.w > 0.01 && rect.h > 0.01

  return (
    <ToolLayout
      title="Crop Image"
      icon="✂️"
      description="Drag a box over the image to crop it. Click and drag to select."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="One image file" preview={false} />

      {file && url && (
        <div className="mt-5">
          <div className="relative inline-block max-w-full select-none overflow-hidden rounded-lg border border-white/10 bg-black/30">
            <img
              ref={imgRef}
              src={url}
              alt="crop"
              draggable={false}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              className="block max-h-96 w-auto cursor-crosshair"
            />
            {rect && (
              <div
                className="pointer-events-none absolute border-2 border-violet-400 bg-violet-400/10"
                style={{
                  left: `${rect.x * 100}%`,
                  top: `${rect.y * 100}%`,
                  width: `${rect.w * 100}%`,
                  height: `${rect.h * 100}%`,
                }}
              />
            )}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            {hasSel
              ? `Selection: ${Math.round(rect!.w * 100)}% × ${Math.round(rect!.h * 100)}% of image`
              : 'Drag on the image to draw a crop box.'}
          </p>
        </div>
      )}

      {result && (
        <p className="mt-4 text-sm text-green-400">Done — {formatBytes(result.size)}. Saved.</p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Cropping…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!hasSel || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Crop &amp; download
      </button>
    </ToolLayout>
  )
}
