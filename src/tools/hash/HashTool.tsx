import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import { HASH_ALGOS, hashBuffer, hashText, type HashAlgo } from '../../lib/hash'

export default function HashTool() {
  const [mode, setMode] = useState<'text' | 'file'>('text')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [algo, setAlgo] = useState<HashAlgo>('SHA-256')
  const [hash, setHash] = useState('')
  const [expected, setExpected] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run() {
    setError('')
    setHash('')
    setBusy(true)
    try {
      if (mode === 'text') {
        setHash(await hashText(text, algo))
      } else if (files[0]) {
        setHash(await hashBuffer(await files[0].arrayBuffer(), algo))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Hashing failed')
    } finally {
      setBusy(false)
    }
  }

  const match = hash && expected ? hash.toLowerCase() === expected.trim().toLowerCase() : null

  return (
    <ToolLayout
      title="Hash & Verify"
      icon="🔑"
      description="Compute SHA hashes of text or a file. Paste an expected hash to verify integrity."
    >
      <div className="mb-4 flex gap-2">
        {(['text', 'file'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-lg px-4 py-1.5 text-sm capitalize ${
              mode === m ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {mode === 'text' ? (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="Text to hash…"
          className="w-full resize-none rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
        />
      ) : (
        <DropZone files={files} onFiles={setFiles} hint="Any file" />
      )}

      <div className="mt-4">
        <label className="text-sm text-gray-400">Algorithm</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {HASH_ALGOS.map((a) => (
            <button
              key={a}
              onClick={() => setAlgo(a)}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                algo === a ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {hash && (
        <div className="mt-4">
          <label className="text-sm text-gray-400">Digest</label>
          <p className="mt-1 break-all rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
            {hash}
          </p>
        </div>
      )}

      <div className="mt-4">
        <label className="text-sm text-gray-400">Expected hash (optional — to verify)</label>
        <input
          value={expected}
          onChange={(e) => setExpected(e.target.value)}
          placeholder="Paste a hash to compare"
          className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
        {match !== null && (
          <p className={`mt-2 text-sm ${match ? 'text-green-400' : 'text-red-400'}`}>
            {match ? '✓ Match — integrity confirmed' : '✗ Does not match'}
          </p>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      <button
        onClick={run}
        disabled={busy || (mode === 'file' && !files[0])}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Compute hash
      </button>
    </ToolLayout>
  )
}
