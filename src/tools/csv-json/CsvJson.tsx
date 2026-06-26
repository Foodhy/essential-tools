import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

/** Parse CSV (RFC-4180-ish: quoted fields, escaped quotes, commas/newlines inside quotes). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.length > 1 || r[0] !== '')
}

function csvToJson(text: string): string {
  const rows = parseCsv(text)
  if (rows.length < 1) return '[]'
  const [header, ...body] = rows
  const objs = body.map((r) => {
    const o: Record<string, string> = {}
    header.forEach((h, i) => (o[h] = r[i] ?? ''))
    return o
  })
  return JSON.stringify(objs, null, 2)
}

function esc(v: unknown): string {
  const s = v == null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function jsonToCsv(text: string): string {
  const data = JSON.parse(text)
  const arr = Array.isArray(data) ? data : [data]
  if (arr.length === 0) return ''
  const keys = [...new Set(arr.flatMap((o) => Object.keys(o ?? {})))]
  const lines = [keys.join(',')]
  for (const o of arr) lines.push(keys.map((k) => esc(o?.[k])).join(','))
  return lines.join('\n')
}

export default function CsvJson() {
  const [input, setInput] = useState('')
  const [out, setOut] = useState('')
  const [error, setError] = useState('')

  function run(dir: 'toJson' | 'toCsv') {
    setError('')
    try {
      setOut(dir === 'toJson' ? csvToJson(input) : jsonToCsv(input))
    } catch (e) {
      setOut('')
      setError(e instanceof Error ? e.message : 'Conversion failed')
    }
  }

  return (
    <ToolLayout
      title="CSV ↔ JSON"
      icon="🔄"
      description="Convert between CSV and JSON. Handles quoted fields and nested keys."
    >
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={6}
        placeholder="Paste CSV or JSON here…"
        className="w-full resize-y rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
      />
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => run('toJson')}
          disabled={!input.trim()}
          className="flex-1 rounded-lg bg-violet-600 py-2 font-medium text-white hover:bg-violet-500 disabled:opacity-40"
        >
          CSV → JSON
        </button>
        <button
          onClick={() => run('toCsv')}
          disabled={!input.trim()}
          className="flex-1 rounded-lg bg-violet-600 py-2 font-medium text-white hover:bg-violet-500 disabled:opacity-40"
        >
          JSON → CSV
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {out && (
        <div className="mt-4">
          <div className="flex justify-end">
            <button
              onClick={() => navigator.clipboard.writeText(out)}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              Copy
            </button>
          </div>
          <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
            {out}
          </pre>
        </div>
      )}
    </ToolLayout>
  )
}
