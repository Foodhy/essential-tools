import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, TOOLS, type ToolCategory, type ToolMeta } from '../lib/tools'

/** Per-category visual identity: gradient for the preview tile + accent ring. */
const CAT_STYLE: Record<ToolCategory, { grad: string; ring: string; dot: string }> = {
  PDF: {
    grad: 'from-rose-500/30 via-orange-500/20 to-amber-500/10',
    ring: 'group-hover:border-rose-400/60',
    dot: 'bg-rose-400',
  },
  Image: {
    grad: 'from-violet-500/30 via-fuchsia-500/20 to-purple-500/10',
    ring: 'group-hover:border-violet-400/60',
    dot: 'bg-violet-400',
  },
  'Audio/Video': {
    grad: 'from-cyan-500/30 via-sky-500/20 to-blue-500/10',
    ring: 'group-hover:border-cyan-400/60',
    dot: 'bg-cyan-400',
  },
  Data: {
    grad: 'from-emerald-500/30 via-teal-500/20 to-green-500/10',
    ring: 'group-hover:border-emerald-400/60',
    dot: 'bg-emerald-400',
  },
}

function ToolCard({ tool }: { tool: ToolMeta }) {
  const s = CAT_STYLE[tool.category]
  const card = (
    <div
      className={`group flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] transition-all duration-200 ${
        tool.ready ? `${s.ring} hover:-translate-y-0.5 hover:bg-white/[0.05]` : 'opacity-50'
      }`}
    >
      {/* Preview tile — gradient backdrop with the tool glyph. */}
      <div className={`relative flex h-28 items-center justify-center bg-gradient-to-br ${s.grad}`}>
        <span className="text-5xl drop-shadow-lg transition-transform duration-200 group-hover:scale-110">
          {tool.icon}
        </span>
        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium text-gray-300 backdrop-blur">
          <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
          {tool.category}
        </span>
        {!tool.ready && (
          <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-gray-400">
            Soon
          </span>
        )}
      </div>
      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-medium text-gray-100">{tool.name}</h3>
        <p className="mt-1 text-sm leading-snug text-gray-500">{tool.description}</p>
      </div>
    </div>
  )
  return tool.ready ? (
    <Link to={tool.path} className="block h-full">
      {card}
    </Link>
  ) : (
    <div className="h-full cursor-not-allowed">{card}</div>
  )
}

export default function ToolGrid() {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<ToolCategory | 'All'>('All')

  const counts = useMemo(() => {
    const m: Record<string, number> = { All: TOOLS.length }
    for (const c of CATEGORIES) m[c] = TOOLS.filter((t) => t.category === c).length
    return m
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return TOOLS.filter((t) => {
      if (active !== 'All' && t.category !== active) return false
      if (!q) return true
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      )
    })
  }, [query, active])

  // Grouped view only when browsing everything with no search; otherwise a flat grid.
  const grouped = active === 'All' && !query.trim()

  const chips: (ToolCategory | 'All')[] = ['All', ...CATEGORIES]

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="pt-12 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          🧰 Offline Toolbox
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-gray-400">
          {TOOLS.length} PDF, image, audio &amp; data tools that run 100% on your device. No upload,
          no internet needed.
        </p>
      </header>

      {/* Sticky search + category filter bar. */}
      <div className="sticky top-0 z-10 -mx-4 mt-8 bg-[#0a0a0f]/80 px-4 py-4 backdrop-blur">
        <div className="mx-auto max-w-xl">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools…"
            className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-gray-100 placeholder-gray-500 outline-none focus:border-violet-400"
          />
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {chips.map((c) => (
            <button
              key={c}
              onClick={() => setActive(c)}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                active === c
                  ? 'border-violet-400/60 bg-violet-500/20 text-white'
                  : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/25 hover:text-gray-200'
              }`}
            >
              {c}
              <span className="ml-1.5 text-xs text-gray-500">{counts[c]}</span>
            </button>
          ))}
        </div>
      </div>

      {grouped ? (
        CATEGORIES.map((cat) => {
          const tools = filtered.filter((t) => t.category === cat)
          if (tools.length === 0) return null
          return (
            <section key={cat} className="mt-10">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-400">
                <span className={`h-2 w-2 rounded-full ${CAT_STYLE[cat].dot}`} />
                {cat}
                <span className="text-gray-600">{tools.length}</span>
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {tools.map((t) => (
                  <ToolCard key={t.id} tool={t} />
                ))}
              </div>
            </section>
          )
        })
      ) : (
        <>
          <p className="mt-8 text-sm text-gray-500">
            {filtered.length} tool{filtered.length === 1 ? '' : 's'}
            {active !== 'All' ? ` in ${active}` : ''}
            {query.trim() ? ` matching “${query.trim()}”` : ''}
          </p>
          {filtered.length === 0 ? (
            <p className="mt-10 text-center text-gray-500">No tools match. Try another search.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((t) => (
                <ToolCard key={t.id} tool={t} />
              ))}
            </div>
          )}
        </>
      )}

      <footer className="mt-16 text-center text-xs text-gray-600">
        🔒 Everything runs locally in your browser. Files never leave your device.
      </footer>
    </div>
  )
}
