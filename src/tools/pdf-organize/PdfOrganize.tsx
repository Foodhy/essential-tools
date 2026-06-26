import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getPdfWorker } from '../../lib/worker'
import { saveBlob, withExtension } from '../../lib/files'

interface Page {
  /** 0-based index in the original document. */
  orig: number
  url: string
}

const MAX = 80

export default function PdfOrganize() {
  const [files, setFiles] = useState<File[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const file = files[0]

  useEffect(() => {
    let cancelled = false
    const urls: string[] = []
    setPages([])
    setDone(false)
    setError('')
    if (!file) return
    setLoading(true)
    ;(async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        const buf = await file.arrayBuffer()
        const doc = await pdfjs.getDocument({ data: buf }).promise
        if (cancelled) return
        const limit = Math.min(doc.numPages, MAX)
        for (let i = 1; i <= limit; i++) {
          const page = await doc.getPage(i)
          const base = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: 140 / base.width })
          const canvas = document.createElement('canvas')
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise
          page.cleanup()
          if (cancelled) return
          const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
          if (!blob) continue
          const url = URL.createObjectURL(blob)
          urls.push(url)
          setPages((prev) => [...prev, { orig: i - 1, url }])
        }
        await doc.destroy()
        if (!cancelled) setLoading(false)
      } catch {
        if (!cancelled) {
          setError('Could not read this PDF')
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
      urls.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [file])

  function remove(i: number) {
    setPages((p) => p.filter((_, j) => j !== i))
  }
  function move(i: number, dir: -1 | 1) {
    setPages((p) => {
      const j = i + dir
      if (j < 0 || j >= p.length) return p
      const next = [...p]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }

  async function run() {
    if (!file || pages.length === 0) return
    setError('')
    setDone(false)
    setBusy(true)
    try {
      const buf = await file.arrayBuffer()
      const bytes = await getPdfWorker().reorderPages(buf, pages.map((p) => p.orig))
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      await saveBlob(blob, withExtension(file.name, 'organized.pdf'))
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save PDF')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Organize PDF"
      icon="🗂️"
      description="Delete and reorder pages, then save a new PDF."
    >
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" preview={false} />

      {pages.length > 0 && (
        <div className="mt-5">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {pages.map((p, i) => (
              <div key={p.url} className="overflow-hidden rounded-md border border-white/10">
                <img src={p.url} alt={`Page ${p.orig + 1}`} className="block w-full bg-white" />
                <div className="flex items-center justify-between gap-1 bg-black/40 px-1.5 py-1 text-xs">
                  <button
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="text-gray-300 hover:text-violet-300 disabled:opacity-30"
                    aria-label="Move left"
                  >
                    ◀
                  </button>
                  <span className="text-gray-500">p{p.orig + 1}</span>
                  <button
                    onClick={() => remove(i)}
                    className="text-gray-300 hover:text-red-400"
                    aria-label="Delete"
                  >
                    ✕
                  </button>
                  <button
                    onClick={() => move(i, 1)}
                    disabled={i === pages.length - 1}
                    className="text-gray-300 hover:text-violet-300 disabled:opacity-30"
                    aria-label="Move right"
                  >
                    ▶
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-gray-500">{pages.length} pages in output</p>
        </div>
      )}

      {loading && <p className="mt-3 text-sm text-gray-500">Rendering pages…</p>}
      {done && <p className="mt-4 text-sm text-green-400">Done. Saved.</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Saving…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={pages.length === 0 || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Save organized PDF
      </button>
    </ToolLayout>
  )
}
