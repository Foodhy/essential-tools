import { useMemo, useState } from 'react'
import { marked } from 'marked'
import ToolLayout from '../../components/ToolLayout'
import { downloadBlob } from '../../lib/files'

const SAMPLE = `# Hello

Some **bold** and *italic* text, plus a [link](https://example.com).

- one
- two

\`\`\`js
console.log('code')
\`\`\`
`

export default function MarkdownTool() {
  const [md, setMd] = useState(SAMPLE)
  const [tab, setTab] = useState<'preview' | 'html'>('preview')

  // marked.parse is synchronous for string input.
  const html = useMemo(() => marked.parse(md, { async: false }) as string, [md])

  return (
    <ToolLayout
      title="Markdown → HTML"
      icon="📄"
      description="Convert Markdown to HTML with a live preview."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={md}
          onChange={(e) => setMd(e.target.value)}
          rows={16}
          placeholder="Type Markdown…"
          className="w-full resize-y rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
        <div className="rounded-lg border border-white/10 bg-black/30">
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
              onClick={() => navigator.clipboard.writeText(html)}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              Copy HTML
            </button>
          </div>
          {tab === 'preview' ? (
            <div
              className="markdown-preview max-h-96 overflow-auto px-4 py-3 text-sm text-gray-200"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <pre className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs text-green-300">
              {html}
            </pre>
          )}
        </div>
      </div>

      <button
        onClick={() =>
          downloadBlob(new Blob([html], { type: 'text/html' }), 'document.html')
        }
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500"
      >
        Download .html
      </button>
    </ToolLayout>
  )
}
