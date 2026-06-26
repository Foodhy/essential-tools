import { useEffect, useState } from 'react'

interface PdfPageGridProps {
  file: File
  /** Currently selected 1-based page numbers. */
  selected: Set<number>
  onToggle: (page: number) => void
}

interface Thumb {
  page: number
  url: string
}

/** Cap thumbnail rendering so a huge PDF doesn't lock the tab. */
const MAX_THUMBS = 60

/**
 * Renders a grid of clickable page thumbnails for a PDF. Clicking a page toggles
 * it in/out of the selection so the user can see and pick pages visually instead
 * of typing a range blind.
 */
export default function PdfPageGrid({ file, selected, onToggle }: PdfPageGridProps) {
  const [thumbs, setThumbs] = useState<Thumb[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    const urls: string[] = []
    setThumbs([])
    setLoading(true)
    setError(false)
    ;(async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        const buf = await file.arrayBuffer()
        const doc = await pdfjs.getDocument({ data: buf }).promise
        if (cancelled) return
        setTotal(doc.numPages)
        const limit = Math.min(doc.numPages, MAX_THUMBS)
        for (let i = 1; i <= limit; i++) {
          const page = await doc.getPage(i)
          const base = page.getViewport({ scale: 1 })
          const scale = 140 / base.width
          const viewport = page.getViewport({ scale })
          const canvas = document.createElement('canvas')
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          const ctx = canvas.getContext('2d')!
          await page.render({ canvasContext: ctx, viewport }).promise
          page.cleanup()
          if (cancelled) return
          const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
          if (!blob) continue
          const url = URL.createObjectURL(blob)
          urls.push(url)
          setThumbs((prev) => [...prev, { page: i, url }])
        }
        await doc.destroy()
        if (!cancelled) setLoading(false)
      } catch {
        if (!cancelled) {
          setError(true)
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
      urls.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [file])

  if (error) return <p className="text-sm text-red-400">Couldn't render this PDF's pages.</p>

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
        {thumbs.map((t) => {
          const on = selected.has(t.page)
          return (
            <button
              key={t.page}
              type="button"
              onClick={() => onToggle(t.page)}
              className={`relative overflow-hidden rounded-md border-2 transition-colors ${
                on ? 'border-violet-400' : 'border-white/10 hover:border-white/30'
              }`}
            >
              <img src={t.url} alt={`Page ${t.page}`} className="block w-full bg-white" />
              <span
                className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  on ? 'bg-violet-500 text-white' : 'bg-black/60 text-gray-300'
                }`}
              >
                {on ? '✓' : t.page}
              </span>
            </button>
          )
        })}
      </div>
      {loading && <p className="mt-3 text-sm text-gray-500">Rendering pages…</p>}
      {total > MAX_THUMBS && (
        <p className="mt-3 text-xs text-amber-400">
          Showing first {MAX_THUMBS} of {total} pages. Use the range box for the rest.
        </p>
      )}
    </div>
  )
}
