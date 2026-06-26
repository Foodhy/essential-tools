import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { recognize } from '../../lib/ocr'

export default function OcrTool() {
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setText('')
    setBusy(true)
    setProgress(undefined)
    setStatus('Loading OCR engine (first run only)…')
    try {
      const result = await recognize(file, (r) => {
        setStatus('Reading text…')
        setProgress(r)
      })
      setText(result.trim() || '(no text detected)')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OCR failed')
    } finally {
      setBusy(false)
      setProgress(undefined)
      setStatus('')
    }
  }

  return (
    <ToolLayout
      title="Image to Text (OCR)"
      icon="🔎"
      description="Extract text from an image or scan. English, fully offline."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="An image with text" />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label={status} />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Extract text
      </button>

      {text && (
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">Result</label>
            <button
              onClick={() => navigator.clipboard.writeText(text)}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              Copy
            </button>
          </div>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 text-sm text-gray-100">
            {text}
          </pre>
        </div>
      )}
    </ToolLayout>
  )
}
