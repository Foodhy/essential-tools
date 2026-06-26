import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

const words = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[\s_-]+/)
    .filter(Boolean)

const TRANSFORMS: { label: string; fn: (s: string) => string }[] = [
  { label: 'UPPERCASE', fn: (s) => s.toUpperCase() },
  { label: 'lowercase', fn: (s) => s.toLowerCase() },
  {
    label: 'Title Case',
    fn: (s) => words(s).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' '),
  },
  {
    label: 'camelCase',
    fn: (s) =>
      words(s)
        .map((w, i) =>
          i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase(),
        )
        .join(''),
  },
  { label: 'snake_case', fn: (s) => words(s).map((w) => w.toLowerCase()).join('_') },
  { label: 'kebab-case', fn: (s) => words(s).map((w) => w.toLowerCase()).join('-') },
]

export default function TextCase() {
  const [input, setInput] = useState('')

  return (
    <ToolLayout title="Text Case Converter" icon="🔡" description="Transform text between common cases.">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={3}
        placeholder="Type some text…"
        className="w-full resize-none rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
      />

      <div className="mt-4 space-y-2">
        {input.trim() &&
          TRANSFORMS.map((t) => {
            const out = t.fn(input)
            return (
              <div
                key={t.label}
                className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">{t.label}</p>
                  <p className="truncate font-mono text-sm text-gray-100">{out}</p>
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(out)}
                  className="shrink-0 rounded bg-white/10 px-2 py-1 text-xs text-gray-200 hover:bg-white/20"
                >
                  Copy
                </button>
              </div>
            )
          })}
      </div>
    </ToolLayout>
  )
}
