import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

const BASES = [
  { label: 'Binary', value: 2 },
  { label: 'Octal', value: 8 },
  { label: 'Decimal', value: 10 },
  { label: 'Hex', value: 16 },
]

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="truncate font-mono text-sm text-gray-100">{value}</p>
      </div>
      <button
        onClick={() => navigator.clipboard.writeText(value)}
        className="shrink-0 rounded bg-white/10 px-2 py-1 text-xs text-gray-200 hover:bg-white/20"
      >
        Copy
      </button>
    </div>
  )
}

export default function NumberBase() {
  const [value, setValue] = useState('')
  const [base, setBase] = useState(10)

  const trimmed = value.trim()
  const parsed = trimmed ? parseInt(trimmed, base) : NaN
  const valid = trimmed !== '' && !Number.isNaN(parsed)

  return (
    <ToolLayout
      title="Number Base Converter"
      icon="🔟"
      description="Convert numbers between binary, octal, decimal and hexadecimal."
    >
      <div className="flex gap-3">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter a number…"
          className="flex-1 rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
        <select
          value={base}
          onChange={(e) => setBase(parseInt(e.target.value, 10))}
          className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-gray-100 outline-none focus:border-violet-400"
        >
          {BASES.map((b) => (
            <option key={b.value} value={b.value} className="bg-gray-900">
              {b.label} ({b.value})
            </option>
          ))}
        </select>
      </div>

      {trimmed !== '' && !valid && (
        <p className="mt-4 text-sm text-red-400">Not a valid base-{base} number.</p>
      )}

      {valid && (
        <div className="mt-4 space-y-2">
          <Row label="Binary" value={'0b' + parsed.toString(2)} />
          <Row label="Octal" value={'0o' + parsed.toString(8)} />
          <Row label="Decimal" value={parsed.toString(10)} />
          <Row label="Hex" value={'0x' + parsed.toString(16).toUpperCase()} />
        </div>
      )}
    </ToolLayout>
  )
}
