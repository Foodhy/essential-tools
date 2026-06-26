import { useMemo, useState } from 'react'
import TurndownService from 'turndown'
import ToolLayout from '../../components/ToolLayout'
import { downloadBlob } from '../../lib/files'

const SAMPLE = `<h1>Title</h1>
<p>Some <strong>bold</strong> and <a href="https://example.com">a link</a>.</p>
<ul><li>one</li><li>two</li></ul>`

const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' })

export default function HtmlMarkdown() {
  const [html, setHtml] = useState(SAMPLE)
  const [copied, setCopied] = useState(false)

  const md = useMemo(() => {
    try {
      return td.turndown(html)
    } catch {
      return ''
    }
  }, [html])

  return (
    <ToolLayout
      title="HTML → Markdown"
      icon="📑"
      description="Convert HTML into clean Markdown."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm text-gray-400">HTML</label>
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            rows={16}
            placeholder="Paste HTML…"
            className="mt-2 w-full resize-y rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">Markdown</label>
            <button
              onClick={() => {
                navigator.clipboard.writeText(md)
                setCopied(true)
              }}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
          <pre className="mt-2 max-h-96 min-h-[24rem] overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
            {md}
          </pre>
        </div>
      </div>

      <button
        onClick={() => downloadBlob(new Blob([md], { type: 'text/markdown' }), 'document.md')}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500"
      >
        Download .md
      </button>
    </ToolLayout>
  )
}
