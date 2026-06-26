import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

function encode(s: string): string {
  return btoa(unescape(encodeURIComponent(s)))
}
function decode(s: string): string {
  return decodeURIComponent(escape(atob(s.trim())))
}

export default function Base64Tool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [error, setError] = useState('')

  let output = ''
  try {
    output = input ? (mode === 'encode' ? encode(input) : decode(input)) : ''
    if (error) setError('')
  } catch {
    output = ''
    if (!error) setError('Invalid Base64 input')
  }

  return (
    <ToolLayout
      title="Base64 Encode / Decode"
      icon="🔤"
      description="Convert text to and from Base64. Unicode-safe."
    >
      <div className="mb-4 flex gap-2">
        {(['encode', 'decode'] as const).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m)
              setError('')
            }}
            className={`rounded-lg px-4 py-1.5 text-sm capitalize ${
              mode === m ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={4}
        placeholder={mode === 'encode' ? 'Text to encode…' : 'Base64 to decode…'}
        className="w-full resize-none rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
      />

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

      {output && (
        <div className="mt-4">
          <label className="text-sm text-gray-400">Result</label>
          <p className="mt-1 break-all rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
            {output}
          </p>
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
