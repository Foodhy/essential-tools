import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { dump as yamlDump, load as yamlLoad } from 'js-yaml'
import ThemeToggle from '../../components/ThemeToggle'
import CodeEditor from '../../components/CodeEditor'

const SAMPLE_JSON = `{
  "name": "essential-tools",
  "version": "0.4.0",
  "private": true,
  "features": ["json", "yaml", "barcode"],
  "meta": {
    "offline": true,
    "count": 42
  }
}`

type Dir = 'j2y' | 'y2j'

type Result = { text: string; error: string | null }

export default function JsonYaml() {
  const [jsonText, setJsonText] = useState(SAMPLE_JSON)
  const [yamlText, setYamlText] = useState('')
  const [dir, setDir] = useState<Dir>('j2y')
  const [copied, setCopied] = useState<'json' | 'yaml' | null>(null)

  // Compute the derived (target) side from the active (source) side.
  const derived = useMemo<Result>(() => {
    if (dir === 'j2y') {
      if (jsonText.trim() === '') return { text: '', error: null }
      try {
        const parsed: unknown = JSON.parse(jsonText)
        return { text: yamlDump(parsed), error: null }
      } catch (e) {
        return { text: '', error: e instanceof Error ? e.message : 'Invalid JSON' }
      }
    } else {
      if (yamlText.trim() === '') return { text: '', error: null }
      try {
        const parsed: unknown = yamlLoad(yamlText)
        return { text: JSON.stringify(parsed, null, 2), error: null }
      } catch (e) {
        return { text: '', error: e instanceof Error ? e.message : 'Invalid YAML' }
      }
    }
  }, [dir, jsonText, yamlText])

  // Resolve what each textarea shows: the source side shows its own state,
  // the target side shows the derived text.
  const jsonValue = dir === 'j2y' ? jsonText : derived.text
  const yamlValue = dir === 'y2j' ? yamlText : derived.text
  const jsonError = dir === 'j2y' ? derived.error : null
  const yamlError = dir === 'y2j' ? derived.error : null

  const copy = (which: 'json' | 'yaml', value: string) => {
    if (value === '') return
    void navigator.clipboard.writeText(value).then(() => {
      setCopied(which)
      setTimeout(() => setCopied((c) => (c === which ? null : c)), 1200)
    })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <div className="flex items-center justify-between pt-4">
        <Link to="/" className="text-sm text-violet-400 hover:text-violet-300">← All tools</Link>
        <ThemeToggle />
      </div>
      <header className="mt-4 mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-100">
          <span className="text-3xl">🔧</span> JSON ↔ YAML
        </h1>
        <p className="mt-1 text-gray-400">Convert between JSON and YAML, both directions.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-400">
            <span>JSON{dir === 'j2y' ? ' (source)' : ''}</span>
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
              setDir('j2y')
            }}
            language="json"
            height="320px"
          />
          {jsonError && <p className="mt-1 text-xs text-rose-400">{jsonError}</p>}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-400">
            <span>YAML{dir === 'y2j' ? ' (source)' : ''}</span>
            <button
              type="button"
              onClick={() => copy('yaml', yamlValue)}
              className="rounded bg-white/10 px-2 py-0.5 text-xs text-gray-200 hover:bg-white/20"
            >
              {copied === 'yaml' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <CodeEditor
            value={yamlValue}
            onChange={(v) => {
              setYamlText(v)
              setDir('y2j')
            }}
            language="yaml"
            height="320px"
          />
          {yamlError && <p className="mt-1 text-xs text-rose-400">{yamlError}</p>}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400">
        <span>Editing a side auto-converts to the other. Active direction:</span>
        <span className="rounded bg-white/10 px-2 py-0.5 font-medium text-gray-200">
          {dir === 'j2y' ? 'JSON → YAML' : 'YAML → JSON'}
        </span>
      </div>

      <p className="mt-6 text-center text-xs text-gray-600">🔒 Processed entirely on your device. Nothing is uploaded.</p>
    </div>
  )
}
