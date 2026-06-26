import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>?',
}

/** Pick `n` chars from `pool` using crypto RNG with rejection sampling (no modulo bias). */
function randomChars(pool: string, n: number): string {
  const out: string[] = []
  const max = Math.floor(256 / pool.length) * pool.length
  const buf = new Uint8Array(n * 2)
  while (out.length < n) {
    crypto.getRandomValues(buf)
    for (let i = 0; i < buf.length && out.length < n; i++) {
      if (buf[i] < max) out.push(pool[buf[i] % pool.length])
    }
  }
  return out.join('')
}

export default function PasswordTool() {
  const [length, setLength] = useState(20)
  const [opts, setOpts] = useState({ lower: true, upper: true, digits: true, symbols: true })
  const [pwd, setPwd] = useState('')
  const [copied, setCopied] = useState(false)

  function generate() {
    const pool = (Object.keys(SETS) as (keyof typeof SETS)[])
      .filter((k) => opts[k])
      .map((k) => SETS[k])
      .join('')
    if (!pool) return
    setPwd(randomChars(pool, length))
    setCopied(false)
  }

  const strength = Math.min(100, Math.round((length / 32) * 100))

  return (
    <ToolLayout
      title="Password Generator"
      icon="🔐"
      description="Strong random passwords from your device's crypto RNG. Nothing leaves the page."
    >
      <div>
        <label className="text-sm text-gray-400">Length: {length}</label>
        <input
          type="range"
          min={6}
          max={64}
          value={length}
          onChange={(e) => setLength(parseInt(e.target.value, 10))}
          className="mt-2 w-full accent-violet-500"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {(Object.keys(SETS) as (keyof typeof SETS)[]).map((k) => (
          <label
            key={k}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-200"
          >
            <input
              type="checkbox"
              checked={opts[k]}
              onChange={(e) => setOpts({ ...opts, [k]: e.target.checked })}
              className="accent-violet-500"
            />
            {k === 'digits' ? 'Numbers (0-9)' : k === 'symbols' ? 'Symbols (!@#)' : `${k} letters`}
          </label>
        ))}
      </div>

      <button
        onClick={generate}
        className="mt-5 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500"
      >
        Generate
      </button>

      {pwd && (
        <div className="mt-4">
          <div className="flex items-center gap-2 rounded-lg bg-black/40 p-3">
            <code className="flex-1 break-all font-mono text-sm text-green-300">{pwd}</code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(pwd)
                setCopied(true)
              }}
              className="shrink-0 rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full ${strength < 50 ? 'bg-amber-400' : 'bg-green-400'}`}
              style={{ width: `${strength}%` }}
            />
          </div>
        </div>
      )}
    </ToolLayout>
  )
}
