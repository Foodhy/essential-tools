import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CATEGORIES,
  TOOLS,
  getTool,
  isOfflineReady,
  type ToolCategory,
  type ToolMeta,
} from '../lib/tools'
import { getFavorites, getRecents, toggleFavorite } from '../lib/prefs'
import ThemeToggle from './ThemeToggle'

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
  Dev: {
    grad: 'from-indigo-500/30 via-blue-500/20 to-indigo-500/10',
    ring: 'group-hover:border-indigo-400/60',
    dot: 'bg-indigo-400',
  },
}

function ToolCard({
  tool,
  fav,
  onToggleFav,
}: {
  tool: ToolMeta
  fav: boolean
  onToggleFav: (id: string) => void
}) {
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
        {tool.ready && !isOfflineReady(tool.id) && (
          <span
            title="Downloads an engine/model on first use — needs one online session, then works offline."
            className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-amber-300 backdrop-blur"
          >
            ⤓ 1st-use download
          </span>
        )}
        {/* Favorite toggle — stops navigation so clicking the star only pins. */}
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onToggleFav(tool.id)
          }}
          aria-label={fav ? 'Remove favorite' : 'Add favorite'}
          className={`absolute bottom-2 right-2 text-lg leading-none transition-transform hover:scale-125 ${
            fav ? 'text-amber-300' : 'text-white/30 hover:text-white/70'
          }`}
        >
          {fav ? '★' : '☆'}
        </button>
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

const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export default function ToolGrid() {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<ToolCategory | 'All'>('All')
  const [offlineOnly, setOfflineOnly] = useState(false)
  const [favs, setFavs] = useState<string[]>([])
  const [recents, setRecents] = useState<string[]>([])
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setFavs(getFavorites())
    setRecents(getRecents())
  }, [])

  // Press "/" anywhere to jump to the search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const favSet = useMemo(() => new Set(favs), [favs])
  const onToggleFav = (id: string) => setFavs(toggleFavorite(id))

  const counts = useMemo(() => {
    const m: Record<string, number> = { All: TOOLS.length }
    for (const c of CATEGORIES) m[c] = TOOLS.filter((t) => t.category === c).length
    return m
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return TOOLS.filter((t) => {
      if (active !== 'All' && t.category !== active) return false
      if (offlineOnly && !isOfflineReady(t.id)) return false
      if (!q) return true
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      )
    })
  }, [query, active, offlineOnly])

  // Grouped view (with favorites/recents) only when browsing all with no search.
  const grouped = active === 'All' && !query.trim()
  const favTools = favs.map(getTool).filter((t): t is ToolMeta => !!t)
  const recentTools = recents.map(getTool).filter((t): t is ToolMeta => !!t && !favSet.has(t.id))

  const chips: (ToolCategory | 'All')[] = ['All', ...CATEGORIES]

  const renderCard = (t: ToolMeta) => (
    <ToolCard key={t.id} tool={t} fav={favSet.has(t.id)} onToggleFav={onToggleFav} />
  )

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <div className="flex justify-end pt-4">
        <ThemeToggle />
      </div>
      <header className="pt-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-100 sm:text-5xl">
          🧰 Offline Toolbox
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-gray-400">
          {TOOLS.length} PDF, image, audio &amp; data tools that run 100% on your device. No upload,
          no internet needed.
        </p>
      </header>

      {/* Sticky search + category filter bar. */}
      <div className="sticky top-0 z-10 -mx-4 mt-8 bg-[#0a0a0f]/80 px-4 py-4 backdrop-blur">
        <div className="relative mx-auto max-w-xl">
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools…"
            className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-2.5 pr-12 text-gray-100 placeholder-gray-500 outline-none focus:border-violet-400"
          />
          <kbd className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded border border-white/15 px-1.5 py-0.5 text-xs text-gray-500">
            /
          </kbd>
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
          <span className="mx-1 self-center text-white/15">|</span>
          <button
            onClick={() => setOfflineOnly((v) => !v)}
            title="Show only tools that work fully offline (no first-use download)."
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              offlineOnly
                ? 'border-emerald-400/60 bg-emerald-500/20 text-white'
                : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/25 hover:text-gray-200'
            }`}
          >
            🔌 Offline-ready
            <span className="ml-1.5 text-xs text-gray-500">
              {TOOLS.filter((t) => isOfflineReady(t.id)).length}
            </span>
          </button>
        </div>
      </div>

      {grouped ? (
        <>
          {favTools.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-400">
                <span className="text-amber-300">★</span> Favorites
                <span className="text-gray-600">{favTools.length}</span>
              </h2>
              <div className={GRID}>{favTools.map(renderCard)}</div>
            </section>
          )}

          {recentTools.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-400">
                🕘 Recently used
              </h2>
              <div className={GRID}>{recentTools.slice(0, 4).map(renderCard)}</div>
            </section>
          )}

          {CATEGORIES.map((cat) => {
            const tools = filtered.filter((t) => t.category === cat)
            if (tools.length === 0) return null
            return (
              <section key={cat} className="mt-10">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-400">
                  <span className={`h-2 w-2 rounded-full ${CAT_STYLE[cat].dot}`} />
                  {cat}
                  <span className="text-gray-600">{tools.length}</span>
                </h2>
                <div className={GRID}>{tools.map(renderCard)}</div>
              </section>
            )
          })}
        </>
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
            <div className={`mt-4 ${GRID}`}>{filtered.map(renderCard)}</div>
          )}
        </>
      )}

      <footer className="mt-16 text-center text-xs text-gray-600">
        🔒 Everything runs locally in your browser. Files never leave your device.
      </footer>
    </div>
  )
}
