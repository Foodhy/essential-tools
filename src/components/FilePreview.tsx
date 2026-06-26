import { useEffect, useRef, useState } from 'react'
import { formatBytes } from '../lib/files'
import { fileKind, formatDuration } from '../lib/media'

interface FilePreviewProps {
  file: File
  /** Compact thumbnail (used in lists) vs full preview. */
  compact?: boolean
}

/**
 * Renders an inline preview of a file by kind: images and video/audio players
 * inline, PDFs as a rendered first-page thumbnail. Shows quick metadata so the
 * user can confirm what they're about to process before running a tool.
 */
export default function FilePreview({ file, compact = false }: FilePreviewProps) {
  const kind = fileKind(file)
  const [url, setUrl] = useState('')
  const [meta, setMeta] = useState('')

  useEffect(() => {
    if (kind === 'pdf' || kind === 'other') {
      setUrl('')
      return
    }
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file, kind])

  const size = formatBytes(file.size)

  if (kind === 'pdf') return <PdfThumb file={file} compact={compact} />

  if (kind === 'image' && url) {
    return (
      <figure className="overflow-hidden rounded-lg border border-white/10 bg-black/30">
        <img
          src={url}
          alt={file.name}
          onLoad={(e) => {
            const img = e.currentTarget
            setMeta(`${img.naturalWidth} × ${img.naturalHeight} px`)
          }}
          className={`mx-auto block ${compact ? 'max-h-40' : 'max-h-80'} w-auto object-contain`}
        />
        <figcaption className="border-t border-white/10 px-3 py-2 text-xs text-gray-400">
          {meta || 'Image'} · {size}
        </figcaption>
      </figure>
    )
  }

  if (kind === 'video' && url) {
    return (
      <figure className="overflow-hidden rounded-lg border border-white/10 bg-black/30">
        <video
          src={url}
          controls
          onLoadedMetadata={(e) => {
            const v = e.currentTarget
            setMeta(`${v.videoWidth} × ${v.videoHeight} px · ${formatDuration(v.duration)}`)
          }}
          className={`mx-auto block ${compact ? 'max-h-40' : 'max-h-80'} w-auto`}
        />
        <figcaption className="border-t border-white/10 px-3 py-2 text-xs text-gray-400">
          {meta || 'Video'} · {size}
        </figcaption>
      </figure>
    )
  }

  if (kind === 'audio' && url) {
    return (
      <figure className="rounded-lg border border-white/10 bg-black/30 p-3">
        <audio
          src={url}
          controls
          onLoadedMetadata={(e) => setMeta(formatDuration(e.currentTarget.duration))}
          className="w-full"
        />
        <figcaption className="mt-2 text-xs text-gray-400">
          {meta ? `${meta} · ` : ''}
          {size}
        </figcaption>
      </figure>
    )
  }

  return null
}

/** Renders a PDF's first page to a canvas as a thumbnail, plus its page count. */
function PdfThumb({ file, compact }: { file: File; compact: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pages, setPages] = useState<number | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setPages(null)
    setError(false)
    ;(async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        const buf = await file.arrayBuffer()
        const doc = await pdfjs.getDocument({ data: buf }).promise
        if (cancelled) return
        setPages(doc.numPages)
        const page = await doc.getPage(1)
        const canvas = canvasRef.current
        if (!canvas || cancelled) return
        const maxW = compact ? 160 : 320
        const base = page.getViewport({ scale: 1 })
        const scale = maxW / base.width
        const viewport = page.getViewport({ scale })
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport }).promise
        page.cleanup()
        await doc.destroy()
      } catch {
        if (!cancelled) setError(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [file, compact])

  return (
    <figure className="overflow-hidden rounded-lg border border-white/10 bg-black/30">
      <div className="flex justify-center bg-white/5 p-3">
        {error ? (
          <div className="py-8 text-sm text-gray-500">Couldn't render preview</div>
        ) : (
          <canvas ref={canvasRef} className={`${compact ? 'max-h-40' : 'max-h-80'} w-auto`} />
        )}
      </div>
      <figcaption className="border-t border-white/10 px-3 py-2 text-xs text-gray-400">
        {pages === null ? 'Reading…' : `${pages} page${pages === 1 ? '' : 's'}`} ·{' '}
        {formatBytes(file.size)}
      </figcaption>
    </figure>
  )
}
