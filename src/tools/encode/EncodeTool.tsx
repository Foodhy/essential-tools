import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

function htmlEncode(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function htmlDecode(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
}

function safeUrlDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return ''
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="truncate font-mono text-sm text-gray-100">{value}</p>
      </div>
      <button
        onClick={() => navigator.clipboard.writeText(value)}
        className="shrink-0 rounded bg-white/10 px-2 py-1 text-xs text-gray-200 hover:bg-white/20"
      >
        Copy
      </button>
    </div>
  )
}

export default function EncodeTool() {
  const [input, setInput] = useState('')

  return (
    <ToolLayout
      title="URL & HTML Encode"
      icon="🔗"
      description="Encode and decode URL components and HTML entities, live."
    >
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={3}
        placeholder="Type some text…"
        className="w-full resize-y rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
      />

      {input && (
        <div className="mt-4 space-y-2">
          <Row label="URL encoded" value={encodeURIComponent(input)} />
          <Row label="URL decoded" value={safeUrlDecode(input)} />
          <Row label="HTML encoded" value={htmlEncode(input)} />
          <Row label="HTML decoded" value={htmlDecode(input)} />
        </div>
      )}
    </ToolLayout>
  )
}
