import { useState, type ReactNode } from 'react'
import ToolLayout from '../../components/ToolLayout'

interface Match {
  value: string
  index: number
  groups: string[]
}

export default function RegexTester() {
  const [pattern, setPattern] = useState('')
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState('')

  let error = ''
  let matches: Match[] = []
  let re: RegExp | null = null

  if (pattern) {
    try {
      re = new RegExp(pattern, flags)
    } catch (e) {
      error = e instanceof Error ? e.message : 'Invalid regular expression.'
    }
  }

  if (re && text) {
    const global = re.flags.includes('g')
    if (global) {
      for (const m of text.matchAll(re)) {
        matches.push({ value: m[0], index: m.index ?? 0, groups: m.slice(1) })
      }
    } else {
      const m = re.exec(text)
      if (m) matches.push({ value: m[0], index: m.index, groups: m.slice(1) })
    }
  }

  // Build highlighted output; guard against zero-length matches to avoid stalling.
  let highlighted: ReactNode = text
  if (re && text && matches.length) {
    const parts: ReactNode[] = []
    let cursor = 0
    matches.forEach((m, i) => {
      if (m.index < cursor) return
      parts.push(text.slice(cursor, m.index))
      if (m.value.length > 0) {
        parts.push(
          <mark key={i} className="bg-violet-500/40 text-white rounded px-0.5">
            {m.value}
          </mark>,
        )
        cursor = m.index + m.value.length
      } else {
        cursor = m.index
      }
    })
    parts.push(text.slice(cursor))
    highlighted = parts
  }

  return (
    <ToolLayout title="Regex Tester" icon="🔍" description="Test a regular expression against text, live, on your device.">
      <div className="flex gap-3">
        <input
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="pattern"
          className="flex-1 rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
        <input
          value={flags}
          onChange={(e) => setFlags(e.target.value)}
          placeholder="flags"
          className="w-24 rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="Test text…"
        className="mt-3 w-full resize-y rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
      />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {!error && re && text && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-gray-400">
            {matches.length} match{matches.length === 1 ? '' : 'es'}
          </p>

          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 font-mono text-sm text-gray-100">
            {highlighted}
          </pre>

          {matches.length > 0 && (
            <div className="space-y-1">
              {matches.map((m, i) => (
                <div key={i} className="rounded-lg bg-white/5 px-3 py-2 font-mono text-sm text-gray-100">
                  <span className="text-gray-500">@{m.index}</span> {m.value}
                  {m.groups.length > 0 && (
                    <span className="text-gray-500"> — groups: [{m.groups.join(', ')}]</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ToolLayout>
  )
}
