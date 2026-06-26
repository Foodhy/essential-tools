import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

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

export default function Timestamp() {
  const [input, setInput] = useState('')

  // Empty input → now. Numeric → epoch (seconds if <1e12, else ms). Else → Date parse.
  let date: Date | null = null
  if (!input.trim()) date = new Date()
  else if (/^\d+$/.test(input.trim())) {
    const n = parseInt(input.trim(), 10)
    date = new Date(n < 1e12 ? n * 1000 : n)
  } else {
    const d = new Date(input)
    date = isNaN(d.getTime()) ? null : d
  }

  return (
    <ToolLayout
      title="Timestamp Converter"
      icon="🕐"
      description="Convert between Unix epoch and human dates. Empty = now."
    >
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="1700000000 or 2026-06-26 14:30"
        className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-gray-100 outline-none focus:border-violet-400"
      />
      <button
        onClick={() => setInput(String(Math.floor(Date.now() / 1000)))}
        className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-gray-200 hover:bg-white/20"
      >
        Use now
      </button>

      {date ? (
        <div className="mt-4 space-y-2">
          <Row label="Unix (seconds)" value={String(Math.floor(date.getTime() / 1000))} />
          <Row label="Unix (milliseconds)" value={String(date.getTime())} />
          <Row label="ISO 8601 (UTC)" value={date.toISOString()} />
          <Row label="Local" value={date.toLocaleString()} />
          <Row label="UTC" value={date.toUTCString()} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-amber-400">Couldn't parse that date or timestamp.</p>
      )}
    </ToolLayout>
  )
}
