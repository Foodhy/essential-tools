import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { encode, decode } from '@toon-format/toon'
import ThemeToggle from '../../components/ThemeToggle'
import CodeEditor from '../../components/CodeEditor'

const SAMPLE_JSON = `{
  "users": [
    { "id": 1, "name": "Ada", "role": "admin" },
    { "id": 2, "name": "Bob", "role": "editor" }
  ],
  "active": true,
  "count": 2
}`

type Dir = 'j2t' | 't2j'
type Delimiter = 'comma' | 'tab' | 'pipe'
type Result = { text: string; error: string | null }

const DELIM_CHAR = { comma: ',', tab: '\t', pipe: '|' } as const

export default function JsonToon() {
  const [jsonText, setJsonText] = useState(SAMPLE_JSON)
  const [toonText, setToonText] = useState('')
  const [dir, setDir] = useState<Dir>('j2t')
  const [delimiter, setDelimiter] = useState<Delimiter>('comma')
  const [copied, setCopied] = useState<'json' | 'toon' | null>(null)

  // Compute the derived (target) side from the active (source) side.
  const derived = useMemo<Result>(() => {
    if (dir === 'j2t') {
      if (jsonText.trim() === '') return { text: '', error: null }
      try {
        const parsed: unknown = JSON.parse(jsonText)
        return { text: encode(parsed, { delimiter: DELIM_CHAR[delimiter] }), error: null }
      } catch (e) {
        return { text: '', error: e instanceof Error ? e.message : 'Invalid JSON' }
      }
    } else {
      if (toonText.trim() === '') return { text: '', error: null }
      try {
        const parsed: unknown = decode(toonText)
        return { text: JSON.stringify(parsed, null, 2), error: null }
      } catch (e) {
        return { text: '', error: e instanceof Error ? e.message : 'Invalid TOON' }
      }
    }
  }, [dir, jsonText, toonText, delimiter])

  const jsonValue = dir === 'j2t' ? jsonText : derived.text
  const toonValue = dir === 't2j' ? toonText : derived.text
  const jsonError = dir === 'j2t' ? derived.error : null
  const toonError = dir === 't2j' ? derived.error : null

  const copy = (which: 'json' | 'toon', value: string) => {
    if (value === '') return
    void navigator.clipboard.writeText(value).then(() => {
      setCopied(which)
      setTimeout(() => setCopied((c) => (c === which ? null : c)), 1200)
    })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <div className="flex items-center justify-between pt-4">
        <Link to="/" className="text-sm text-violet-400 hover:text-violet-300">
          ← All tools
        </Link>
        <ThemeToggle />
      </div>
      <header className="mt-4 mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-100">
          <span className="text-3xl">🪙</span> JSON ↔ TOON
        </h1>
        <p className="mt-1 text-gray-400">
          Convert JSON to Token-Oriented Object Notation (compact, LLM-friendly) and back.
        </p>
      </header>

      {/* Delimiter picker (only affects JSON → TOON encoding). */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-gray-400">
        <span>Delimiter:</span>
        {(['comma', 'tab', 'pipe'] as const).map((d) => (
          <button
            key={d}
            onClick={() => setDelimiter(d)}
            className={`rounded px-3 py-1 transition-colors ${
              delimiter === d
                ? 'bg-violet-600 text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-400">
            <span>JSON{dir === 'j2t' ? ' (source)' : ''}</span>
            <button
              type="button"
              onClick={() => copy('json', jsonValue)}
              className="rounded bg-white/10 px-2 py-0.5 text-xs text-gray-200 hover:bg-white/20"
            >
              {copied === 'json' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <CodeEditor
            value={jsonValue}
            onChange={(v) => {
              setJsonText(v)
              setDir('j2t')
            }}
            language="json"
            height="360px"
          />
          {jsonError && <p className="mt-1 text-xs text-rose-400">{jsonError}</p>}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-400">
            <span>TOON{dir === 't2j' ? ' (source)' : ''}</span>
            <button
              type="button"
              onClick={() => copy('toon', toonValue)}
              className="rounded bg-white/10 px-2 py-0.5 text-xs text-gray-200 hover:bg-white/20"
            >
              {copied === 'toon' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <CodeEditor
            value={toonValue}
            onChange={(v) => {
              setToonText(v)
              setDir('t2j')
            }}
            language="yaml"
            height="360px"
          />
          {toonError && <p className="mt-1 text-xs text-rose-400">{toonError}</p>}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400">
        <span>Editing a side auto-converts to the other. Active direction:</span>
        <span className="rounded bg-white/10 px-2 py-0.5 font-medium text-gray-200">
          {dir === 'j2t' ? 'JSON → TOON' : 'TOON → JSON'}
        </span>
      </div>

      <p className="mt-6 text-center text-xs text-gray-600">
        🔒 Processed entirely on your device. Nothing is uploaded.
      </p>
    </div>
  )
}
