import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'
import CodeEditor from '../../components/CodeEditor'

/* ------------------------------------------------------------------ *
 * Type inference
 * ------------------------------------------------------------------ */

type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json }

function isPlainObject(v: unknown): v is Record<string, Json> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** Turn an arbitrary key into a valid PascalCase interface name. */
function pascalCase(raw: string): string {
  const parts = raw
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  const joined = parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('')
  const cleaned = joined.replace(/^[^A-Za-z_]+/, '')
  return cleaned || 'Item'
}

/** True when a key is a valid unquoted TS identifier. */
function isSafeKey(key: string): boolean {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)
}

interface Generator {
  /** Collected interface blocks, in emission order. */
  blocks: string[]
  /** Interface name → its body text, to dedupe identical shapes. */
  bodyToName: Map<string, string>
  /** Names already taken, to avoid collisions. */
  used: Set<string>
}

/** Reserve a unique interface name derived from `base`. */
function uniqueName(gen: Generator, base: string): string {
  const root = pascalCase(base)
  if (!gen.used.has(root)) {
    gen.used.add(root)
    return root
  }
  let n = 2
  while (gen.used.has(`${root}${n}`)) n++
  const name = `${root}${n}`
  gen.used.add(name)
  return name
}

/** Resolve the TS type string for a value, emitting interfaces as needed. */
function typeOf(value: Json, nameHint: string, gen: Generator): string {
  if (value === null) return 'null'
  switch (typeof value) {
    case 'string':
      return 'string'
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]'
    const singular = nameHint.replace(/s$/i, '') || nameHint
    const memberTypes: string[] = []
    for (const item of value) {
      const t = typeOf(item, singular, gen)
      if (!memberTypes.includes(t)) memberTypes.push(t)
    }
    const inner = memberTypes.length === 1 ? memberTypes[0] : `(${memberTypes.join(' | ')})`
    return `${inner}[]`
  }

  // Object → generate (or reuse) an interface.
  return emitInterface(value, nameHint, gen)
}

/** Build an interface for an object value and return its name. */
function emitInterface(obj: Record<string, Json>, nameHint: string, gen: Generator): string {
  const entries = Object.entries(obj)
  const lines: string[] = []
  for (const [key, val] of entries) {
    const propType = typeOf(val, key, gen)
    const propName = isSafeKey(key) ? key : JSON.stringify(key)
    lines.push(`  ${propName}: ${propType}`)
  }
  const body = lines.join('\n')

  // Reuse an identical shape if one already exists.
  const existing = gen.bodyToName.get(body)
  if (existing) return existing

  const name = uniqueName(gen, nameHint)
  gen.bodyToName.set(body, name)
  const block =
    entries.length === 0
      ? `interface ${name} {}`
      : `interface ${name} {\n${body}\n}`
  gen.blocks.push(block)
  return name
}

interface GenResult {
  code: string
  error?: string
}

function generate(jsonText: string, rootName: string): GenResult {
  const text = jsonText.trim()
  if (!text) return { code: '' }

  let parsed: Json
  try {
    parsed = JSON.parse(text) as Json
  } catch (e) {
    return { code: '', error: (e as Error).message }
  }

  const gen: Generator = { blocks: [], bodyToName: new Map(), used: new Set() }
  const root = pascalCase(rootName.trim() || 'Root')

  if (isPlainObject(parsed)) {
    gen.used.add(root)
    // Emit the root under its chosen name (bypassing dedupe for the root).
    const lines: string[] = []
    for (const [key, val] of Object.entries(parsed)) {
      const propType = typeOf(val, key, gen)
      const propName = isSafeKey(key) ? key : JSON.stringify(key)
      lines.push(`  ${propName}: ${propType}`)
    }
    const block =
      lines.length === 0 ? `interface ${root} {}` : `interface ${root} {\n${lines.join('\n')}\n}`
    gen.blocks.unshift(block)
  } else {
    // Non-object root → a type alias.
    const t = typeOf(parsed, root, gen)
    gen.blocks.push(`type ${root} = ${t}`)
  }

  // Nested interfaces are pushed after the root; keep root first.
  return { code: gen.blocks.join('\n\n') }
}

/* ------------------------------------------------------------------ *
 * Sample
 * ------------------------------------------------------------------ */

const SAMPLE = `{
  "id": 42,
  "name": "Ada Lovelace",
  "active": true,
  "roles": ["admin", "editor"],
  "address": {
    "city": "London",
    "zip": "SW1A"
  },
  "posts": [
    { "title": "Notes", "views": 120, "tags": ["math"] }
  ],
  "nickname": null
}`

/* ------------------------------------------------------------------ *
 * Component
 * ------------------------------------------------------------------ */

export default function JsonToTs() {
  const [input, setInput] = useState(SAMPLE)
  const [rootName, setRootName] = useState('Root')
  const [copied, setCopied] = useState(false)

  const result = useMemo(() => generate(input, rootName), [input, rootName])

  const copy = async () => {
    if (!result.code) return
    try {
      await navigator.clipboard.writeText(result.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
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
          <span className="text-3xl">🧾</span> JSON → TypeScript
        </h1>
        <p className="mt-1 text-gray-400">Generate TypeScript interfaces from a JSON sample.</p>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="text-sm text-gray-400" htmlFor="rootName">
          Root name
        </label>
        <input
          id="rootName"
          value={rootName}
          onChange={(e) => setRootName(e.target.value)}
          placeholder="Root"
          className="w-40 resize-y rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-xs text-gray-100 outline-none focus:border-violet-400"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-400">JSON input</label>
          <CodeEditor
            value={input}
            onChange={setInput}
            language="json"
            height="440px"
            placeholder="Paste JSON…"
          />
          {result.error && <p className="mt-1 text-xs text-rose-400">⚠ {result.error}</p>}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-xs font-medium text-gray-400">TypeScript output</label>
            <button
              onClick={copy}
              disabled={!result.code}
              className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-40"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
          <CodeEditor
            value={
              result.code ||
              (result.error ? '// Fix the JSON to generate types.' : '// Paste JSON to begin.')
            }
            language="typescript"
            readOnly
            height="440px"
          />
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-gray-600">
        🔒 Processed entirely on your device. Nothing is uploaded.
      </p>
    </div>
  )
}
