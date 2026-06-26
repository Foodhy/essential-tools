import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getPdfWorker } from '../../lib/worker'
import { saveBlob, withExtension } from '../../lib/files'

/** Parse "1-3, 5, 8-10" into a sorted, de-duped list of 1-based page numbers. */
function parseRange(input: string, max: number): number[] {
  const out = new Set<number>()
  for (const part of input.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const m = trimmed.match(/^(\d+)\s*-\s*(\d+)$/)
    if (m) {
      const a = parseInt(m[1], 10)
      const b = parseInt(m[2], 10)
      const lo = Math.min(a, b)
      const hi = Math.max(a, b)
      for (let p = lo; p <= hi; p++) if (p >= 1 && p <= max) out.add(p)
    } else if (/^\d+$/.test(trimmed)) {
      const p = parseInt(trimmed, 10)
      if (p >= 1 && p <= max) out.add(p)
    }
  }
  return [...out].sort((a, b) => a - b)
}

export default function PdfSplit() {
  const [files, setFiles] = useState<File[]>([])
  const [count, setCount] = useState(0)
  const [range, setRange] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const file = files[0]

  useEffect(() => {
    setRange('')
    setCount(0)
    setError('')
    if (!file) return
    let cancelled = false
    file
      .arrayBuffer()
      .then((buf) => getPdfWorker().pageCount(buf))
      .then((n) => {
        if (!cancelled) setCount(n)
      })
      .catch(() => {
        if (!cancelled) setError('Could not read this PDF')
      })
    return () => {
      cancelled = true
    }
  }, [file])

  const pages = count ? parseRange(range, count) : []

  async function run() {
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const buf = await file.arrayBuffer()
      const bytes = await getPdfWorker().extractPages(buf, pages)
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      await saveBlob(blob, withExtension(file.name, 'pages.pdf'))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to extract pages')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Split / Extract PDF"
      icon="✂️"
      description="Pick pages or a range to pull into a new PDF."
    >
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {count > 0 && (
        <div className="mt-5">
          <label className="text-sm text-gray-400">
            Pages to extract (1–{count}) — e.g. <code className="text-violet-300">1-3, 5, 8</code>
          </label>
          <input
            value={range}
            onChange={(e) => setRange(e.target.value)}
            placeholder={`1-${count}`}
            className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
          />
          {pages.length > 0 && (
            <p className="mt-2 text-sm text-gray-500">
              {pages.length} page{pages.length > 1 ? 's' : ''} selected
            </p>
          )}
        </div>
      )}

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Extracting…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={pages.length === 0 || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Extract &amp; download
      </button>
    </ToolLayout>
  )
}
