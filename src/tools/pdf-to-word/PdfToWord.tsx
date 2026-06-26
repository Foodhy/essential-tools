import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { extractPdfText } from '../../lib/pdfText'
import { saveBlob, withExtension } from '../../lib/files'

export default function PdfToWord() {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setDone(false)
    setBusy(true)
    setProgress(0)
    try {
      const buf = await file.arrayBuffer()
      const pages = await extractPdfText(buf, (d, t) => setProgress((d / t) * 0.8))
      const hasText = pages.some((p) => p.length > 0)
      if (!hasText) throw new Error('No selectable text found — this PDF may be scanned. Try OCR.')

      const { Document, Packer, Paragraph, TextRun, PageBreak } = await import('docx')
      const children = pages.flatMap((lines, pageIdx) => {
        const paras = lines.map(
          (line) => new Paragraph({ children: [new TextRun(line)] }),
        )
        // Page break between pages (not after the last).
        if (pageIdx < pages.length - 1) {
          paras.push(new Paragraph({ children: [new PageBreak()] }))
        }
        return paras
      })
      setProgress(0.9)
      const doc = new Document({ sections: [{ children }] })
      const blob = await Packer.toBlob(doc)
      await saveBlob(blob, withExtension(file.name, 'docx'))
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed')
    } finally {
      setBusy(false)
      setProgress(undefined)
    }
  }

  return (
    <ToolLayout
      title="PDF → Word"
      icon="📝"
      description="Convert a PDF's text into an editable Word (.docx) document. Text-based PDFs only."
    >
      <DropZone accept="application/pdf" files={files} onFiles={setFiles} hint="One PDF file" />

      {file && (
        <p className="mt-4 text-xs text-gray-500">
          Extracts text and rebuilds it as paragraphs. Complex layouts, columns and images aren't
          preserved; scanned PDFs need OCR first.
        </p>
      )}

      {done && <p className="mt-4 text-sm text-green-400">Done — .docx saved.</p>}
      {error && <p className="mt-4 text-sm text-amber-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label="Converting…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Convert to Word
      </button>
    </ToolLayout>
  )
}
