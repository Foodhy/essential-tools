import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { downloadBlob, withExtension } from '../../lib/files'

export default function WordView() {
  const [files, setFiles] = useState<File[]>([])
  const [html, setHtml] = useState('')
  const [tab, setTab] = useState<'preview' | 'html'>('preview')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const file = files[0]

  useEffect(() => {
    setHtml('')
    setError('')
    if (!file) return
    let cancelled = false
    ;(async () => {
      setBusy(true)
      try {
        const mammoth = (await import('mammoth')).default
        const buf = await file.arrayBuffer()
        const result = await mammoth.convertToHtml({ arrayBuffer: buf })
        if (!cancelled) setHtml(result.value || '<p><em>(empty document)</em></p>')
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not read this Word file')
      } finally {
        if (!cancelled) setBusy(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [file])

  return (
    <ToolLayout
      title="Word Viewer (DOCX → HTML)"
      icon="📘"
      description="Open a Word .docx file and read it, or export it as HTML — all offline."
    >
      <DropZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        files={files}
        onFiles={setFiles}
        hint="A .docx Word file"
        preview={false}
      />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Reading document…" />
        </div>
      )}

      {html && (
        <div className="mt-5 rounded-lg border border-white/10 bg-black/30">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <div className="flex gap-1">
              {(['preview', 'html'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded px-3 py-1 text-xs ${
                    tab === t ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {t === 'preview' ? 'Preview' : 'HTML'}
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                downloadBlob(new Blob([html], { type: 'text/html' }), withExtension(file.name, 'html'))
              }
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              Download .html
            </button>
          </div>
          {tab === 'preview' ? (
            <div
              className="markdown-preview max-h-[30rem] overflow-auto px-4 py-3 text-sm text-gray-200"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <pre className="max-h-[30rem] overflow-auto px-4 py-3 font-mono text-xs text-green-300">
              {html}
            </pre>
          )}
        </div>
      )}
    </ToolLayout>
  )
}
