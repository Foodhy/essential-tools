import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

export default function JsonFormat() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null)

  function process(minify: boolean) {
    if (!input.trim()) return
    try {
      const parsed = JSON.parse(input)
      setOutput(JSON.stringify(parsed, null, minify ? 0 : 2))
      setStatus({ ok: true, msg: minify ? 'Minified' : 'Valid JSON — formatted' })
    } catch (e) {
      setOutput('')
      setStatus({ ok: false, msg: e instanceof Error ? e.message : 'Invalid JSON' })
    }
  }

  return (
    <ToolLayout
      title="JSON Formatter"
      icon="📋"
      description="Validate, pretty-print, or minify JSON."
    >
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={6}
        placeholder='{"hello": "world"}'
        className="w-full resize-none rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
      />

      <div className="mt-3 flex gap-2">
        <button
          onClick={() => process(false)}
          className="rounded-lg bg-violet-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-violet-500"
        >
          Format
        </button>
        <button
          onClick={() => process(true)}
          className="rounded-lg bg-white/10 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/20"
        >
          Minify
        </button>
      </div>

      {status && (
        <p className={`mt-3 text-sm ${status.ok ? 'text-green-400' : 'text-red-400'}`}>
          {status.ok ? '✓ ' : '✗ '}
          {status.msg}
        </p>
      )}

      {output && (
        <div className="mt-4">
          <label className="text-sm text-gray-400">Result</label>
          <pre className="mt-1 max-h-80 overflow-auto rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
            {output}
          </pre>
          <button
            onClick={() => navigator.clipboard.writeText(output)}
            className="mt-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-gray-200 hover:bg-white/20"
          >
            Copy
          </button>
        </div>
      )}
    </ToolLayout>
  )
}
