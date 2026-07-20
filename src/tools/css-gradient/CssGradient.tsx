import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'

interface Stop {
  id: number
  color: string
  pos: number
}

type GradientType = 'linear' | 'radial'

export default function CssGradient() {
  const idRef = useRef(2)
  const [type, setType] = useState<GradientType>('linear')
  const [angle, setAngle] = useState(90)
  const [stops, setStops] = useState<Stop[]>([
    { id: 0, color: '#7c3aed', pos: 0 },
    { id: 1, color: '#06b6d4', pos: 100 },
  ])
  const [copied, setCopied] = useState(false)

  const gradientValue = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.pos - b.pos)
    const stopStr = sorted.map((s) => `${s.color} ${s.pos}%`).join(', ')
    if (type === 'radial') {
      return `radial-gradient(circle, ${stopStr})`
    }
    return `linear-gradient(${angle}deg, ${stopStr})`
  }, [stops, type, angle])

  const css = `background: ${gradientValue};`

  const addStop = () => {
    setStops((prev) => {
      const id = idRef.current++
      return [...prev, { id, color: '#ffffff', pos: 50 }]
    })
  }

  const removeStop = (id: number) => {
    setStops((prev) => (prev.length <= 2 ? prev : prev.filter((s) => s.id !== id)))
  }

  const updateStop = (id: number, patch: Partial<Stop>) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(css)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16">
      <div className="flex items-center justify-between pt-4">
        <Link to="/" className="text-sm text-violet-400 hover:text-violet-300">← All tools</Link>
        <ThemeToggle />
      </div>
      <header className="mt-4 mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-100">
          <span className="text-3xl">🌈</span> CSS Gradient Generator
        </h1>
        <p className="mt-1 text-gray-400">Design a gradient visually and copy the CSS.</p>
      </header>

      <div className="h-56 w-full rounded-xl border border-white/10" style={{ background: gradientValue }} />

      <div className="mt-6 flex items-center gap-2">
        <span className="text-xs text-gray-400">Type</span>
        <div className="flex gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
          {(['linear', 'radial'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={type === t ? 'rounded bg-violet-600 px-3 py-1 text-xs text-white' : 'rounded px-3 py-1 text-xs text-gray-400 hover:text-gray-200'}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {type === 'linear' && (
        <div className="mt-4">
          <label className="text-xs text-gray-400">Angle: {angle}deg</label>
          <input
            type="range"
            min={0}
            max={360}
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
        </div>
      )}

      <div className="mt-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400">Color stops</span>
          <button
            type="button"
            onClick={addStop}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-500"
          >
            Add stop
          </button>
        </div>

        {stops.map((s) => (
          <div key={s.id} className="flex items-center gap-3">
            <input
              type="color"
              value={s.color}
              onChange={(e) => updateStop(s.id, { color: e.target.value })}
              className="h-8 w-10 shrink-0 rounded border border-white/10 bg-transparent"
            />
            <div className="flex-1">
              <label className="text-xs text-gray-400">{s.pos}%</label>
              <input
                type="range"
                min={0}
                max={100}
                value={s.pos}
                onChange={(e) => updateStop(s.id, { pos: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
            <button
              type="button"
              onClick={() => removeStop(s.id)}
              disabled={stops.length <= 2}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100 disabled:opacity-40"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <pre className="mt-4 overflow-auto rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-xs text-gray-200">{css}</pre>

      <div className="mt-4">
        <button
          type="button"
          onClick={copyCss}
          className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-500"
        >
          {copied ? 'Copied!' : 'Copy CSS'}
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-gray-600">🔒 Processed entirely on your device. Nothing is uploaded.</p>
    </div>
  )
}
