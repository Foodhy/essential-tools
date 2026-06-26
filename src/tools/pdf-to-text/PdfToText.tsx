import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { extractPdfText } from '../../lib/pdfText'
import { downloadBlob, withExtension } from '../../lib/files'

export default function PdfToText() {
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setText('')
    setBusy(true)
    setProgress(0)
    try {
      const buf = await file.arrayBuffer()
      const pages = await extractPdfText(buf, (d, t) => setProgress(d / t))
      const joined = pages.map((lines) => lines.join('\n')).join('\n\n')
      setText(joined)
      if (!joined.trim()) setError('No selectable text found — this PDF may be scanned. Try OCR.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to extract text')
    } finally {
      setBusy(false)
      setProgress(undefined)
    }
  }

  return (
    <ToolLayout
      title="PDF → Text"
      icon="📃"
      description="Pull selectable text out of a PDF. (Scanned PDFs need OCR instead.)"
    >
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {error && <p className="mt-4 text-sm text-amber-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label="Extracting text…" />
        </div>
      )}

      {text && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">{text.length.toLocaleString()} characters</label>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(text)
                  setCopied(true)
                }}
                className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
              >
                {copied ? 'Copied ✓' : 'Copy'}
              </button>
              <button
                onClick={() =>
                  downloadBlob(new Blob([text], { type: 'text/plain' }), withExtension(file.name, 'txt'))
                }
                className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
              >
                Download .txt
              </button>
            </div>
          </div>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 font-mono text-sm text-gray-200">
            {text}
          </pre>
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Extract text
      </button>
    </ToolLayout>
  )
}
