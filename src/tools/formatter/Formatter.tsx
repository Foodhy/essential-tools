import { useState } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'
import CodeEditor, { type EditorLang } from '../../components/CodeEditor'

/**
 * Prettier and its language plugins are loaded on demand (dynamic import) so
 * they land in a separate chunk and never bloat the main bundle.
 */

type PluginName = 'babel' | 'estree' | 'postcss' | 'html' | 'yaml' | 'markdown' | 'graphql' | 'angular' | 'xml'

type Lang = {
  id: string
  label: string
  parser: string
  /** Which prettier plugin bundles this parser needs. */
  plugins: PluginName[]
  minify?: boolean
}

const WEB = ['html', 'babel', 'estree', 'postcss'] as const

const LANGS: Lang[] = [
  { id: 'json', label: 'JSON', parser: 'json', plugins: ['babel', 'estree'], minify: true },
  { id: 'json5', label: 'JSON5', parser: 'json5', plugins: ['babel', 'estree'] },
  { id: 'js', label: 'JavaScript', parser: 'babel', plugins: ['babel', 'estree'] },
  { id: 'jsx', label: 'JSX', parser: 'babel', plugins: ['babel', 'estree'] },
  { id: 'ts', label: 'TypeScript', parser: 'babel-ts', plugins: ['babel', 'estree'] },
  { id: 'tsx', label: 'TSX', parser: 'babel-ts', plugins: ['babel', 'estree'] },
  { id: 'css', label: 'CSS', parser: 'css', plugins: ['postcss'] },
  { id: 'scss', label: 'SCSS', parser: 'scss', plugins: ['postcss'] },
  { id: 'less', label: 'LESS', parser: 'less', plugins: ['postcss'] },
  { id: 'html', label: 'HTML', parser: 'html', plugins: [...WEB] },
  { id: 'vue', label: 'Vue', parser: 'vue', plugins: [...WEB] },
  { id: 'angular', label: 'Angular', parser: 'angular', plugins: ['angular', ...WEB] },
  { id: 'xml', label: 'XML', parser: 'xml', plugins: ['xml'] },
  { id: 'yaml', label: 'YAML', parser: 'yaml', plugins: ['yaml'] },
  { id: 'graphql', label: 'GraphQL', parser: 'graphql', plugins: ['graphql'] },
  { id: 'md', label: 'Markdown', parser: 'markdown', plugins: ['markdown'] },
  { id: 'mdx', label: 'MDX', parser: 'mdx', plugins: ['markdown'] },
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PrettierPlugin = any

async function loadPlugins(names: Lang['plugins']): Promise<PrettierPlugin[]> {
  const out: PrettierPlugin[] = []
  for (const n of names) {
    let mod: { default?: unknown }
    switch (n) {
      case 'babel':
        mod = await import('prettier/plugins/babel')
        break
      case 'estree':
        mod = await import('prettier/plugins/estree')
        break
      case 'postcss':
        mod = await import('prettier/plugins/postcss')
        break
      case 'html':
        mod = await import('prettier/plugins/html')
        break
      case 'yaml':
        mod = await import('prettier/plugins/yaml')
        break
      case 'markdown':
        mod = await import('prettier/plugins/markdown')
        break
      case 'graphql':
        mod = await import('prettier/plugins/graphql')
        break
      case 'angular':
        mod = await import('prettier/plugins/angular')
        break
      case 'xml':
        mod = await import('@prettier/plugin-xml')
        break
    }
    out.push(mod.default ?? mod)
  }
  return out
}

const EDITOR_LANG: Record<string, EditorLang> = {
  json: 'json',
  json5: 'json',
  js: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  css: 'css',
  scss: 'css',
  less: 'css',
  html: 'html',
  vue: 'html',
  angular: 'html',
  xml: 'html',
  yaml: 'yaml',
  graphql: 'text',
  md: 'text',
  mdx: 'text',
}

/** A small, deliberately un-formatted sample per language so Beautify shows an effect. */
const SAMPLES: Record<string, string> = {
  json: `{"name":"demo","nested":{"a":1,"b":[1,2,3]},"active":true}`,
  json5: `{name:'demo',nested:{a:1,b:[1,2,3]},active:true,trailing:2,}`,
  js: `const add=(a,b)=>{return a+b}\nconsole.log(add(1,2))`,
  jsx: `const App=()=><div className="box"><h1>Hi</h1><p>{name}</p></div>`,
  ts: `interface P{a:number;b:string}\nconst x:P={a:1,b:"y"}`,
  tsx: `const App=(props:{n:number})=><div className="x">{props.n}</div>`,
  css: `body{margin:0;color:red}.box{padding:10px;display:flex;gap:8px}`,
  scss: `$c:red;.box{color:$c;.inner{margin:0;&:hover{color:blue}}}`,
  less: `@c:red;.box{color:@c;.inner{margin:0;&:hover{color:blue}}}`,
  html: `<!doctype html><html><head><title>Hi</title></head><body><h1>Hello</h1><p>World</p></body></html>`,
  vue: `<template><div><h1>{{msg}}</h1></div></template>\n<script>export default{data(){return{msg:'hi'}}}</script>`,
  angular: `<div *ngFor="let i of items"><button (click)="go(i)">{{i.name}}</button></div>`,
  xml: `<root><item id="1"><name>Ada</name></item><item id="2"><name>Bob</name></item></root>`,
  yaml: `name: demo\nlist: [1, 2, 3]\nnested: {a: 1, b: 2}`,
  graphql: `query{user(id:1){id name posts{title comments{body}}}}`,
  md: `# Title\nSome **bold** and *italic* text.\n- one\n- two`,
  mdx: `# Title\n\n<Callout type="info">Hello</Callout>\n\nSome **text** here.`,
}

/** Values we're free to overwrite when the language changes (user hasn't customised). */
const SAMPLE_VALUES = new Set(Object.values(SAMPLES))

export default function Formatter() {
  const [langId, setLangId] = useState('json')
  const [input, setInput] = useState(SAMPLES.json)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const lang = LANGS.find((l) => l.id === langId) ?? LANGS[0]

  // Switching language loads that language's sample — unless the user has typed
  // their own content (i.e. the input isn't one of our known samples).
  function pickLang(id: string) {
    setLangId(id)
    if (input.trim() === '' || SAMPLE_VALUES.has(input)) {
      setInput(SAMPLES[id] ?? '')
      setOutput('')
      setError('')
    }
  }

  async function beautify() {
    setError('')
    setBusy(true)
    try {
      // JSON gets a guaranteed multi-line indent via the native serializer.
      if (lang.id === 'json') {
        setOutput(JSON.stringify(JSON.parse(input), null, 2))
        return
      }
      const prettier = await import('prettier/standalone')
      const plugins = await loadPlugins(lang.plugins)
      const out = await prettier.format(input, {
        parser: lang.parser,
        plugins,
        printWidth: 80,
        tabWidth: 2,
        semi: true,
      })
      setOutput(out)
    } catch (e) {
      setOutput('')
      setError(`${(e as Error).message} — make sure the input is valid ${lang.label}.`)
    } finally {
      setBusy(false)
    }
  }

  function minify() {
    setError('')
    try {
      // Only JSON has a safe, lossless minify.
      const out = JSON.stringify(JSON.parse(input))
      setOutput(out)
    } catch (e) {
      setOutput('')
      setError((e as Error).message)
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
          <span className="text-3xl">✨</span> Code Formatter
        </h1>
        <p className="mt-1 text-gray-400">
          Beautify JSON, JS, TS, CSS, HTML, YAML &amp; Markdown with Prettier.
        </p>
      </header>

      {/* Language chips */}
      <div className="mb-4 flex flex-wrap gap-2">
        {LANGS.map((l) => (
          <button
            key={l.id}
            onClick={() => pickLang(l.id)}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              l.id === langId
                ? 'border-violet-400/60 bg-violet-500/20 text-white'
                : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/25 hover:text-gray-200'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-400">Input</label>
          <CodeEditor
            value={input}
            onChange={setInput}
            language={EDITOR_LANG[lang.id] ?? 'text'}
            height="360px"
            placeholder="Paste code…"
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-400">
            <span>Output</span>
            {output && (
              <button
                onClick={() => navigator.clipboard.writeText(output)}
                className="rounded bg-white/10 px-2 py-0.5 text-gray-200 hover:bg-white/20"
              >
                Copy
              </button>
            )}
          </div>
          <CodeEditor
            value={output}
            language={EDITOR_LANG[lang.id] ?? 'text'}
            readOnly
            height="360px"
            placeholder="Formatted code appears here…"
          />
        </div>
      </div>

      {error && <p className="mt-2 text-xs text-rose-400">⚠ {error}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={beautify}
          disabled={busy}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-50"
        >
          {busy ? 'Formatting…' : 'Beautify'}
        </button>
        {lang.minify && (
          <button
            onClick={minify}
            className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100"
          >
            Minify
          </button>
        )}
        <button
          onClick={() => {
            setOutput('')
            setError('')
          }}
          className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100"
        >
          Clear output
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-gray-600">
        🔒 Processed entirely on your device. Nothing is uploaded.
      </p>
    </div>
  )
}
