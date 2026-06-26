import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, TOOLS } from '../lib/tools'

export default function ToolGrid() {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return TOOLS
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q),
    )
  }, [query])

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <header className="text-center">
        <h1 className="text-4xl font-bold text-white">🧰 Offline Toolbox</h1>
        <p className="mt-2 text-gray-400">
          PDF, image, audio &amp; data tools that run 100% on your device. No upload, no internet
          needed.
        </p>
      </header>

      <div className="mx-auto mt-8 max-w-md">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tools…"
          className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-gray-100 placeholder-gray-500 outline-none focus:border-violet-400"
        />
      </div>

      {CATEGORIES.map((cat) => {
        const tools = filtered.filter((t) => t.category === cat)
        if (tools.length === 0) return null
        return (
          <section key={cat} className="mt-10">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {cat}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((t) => {
                const card = (
                  <div
                    className={`h-full rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-colors ${
                      t.ready ? 'hover:border-violet-400/60 hover:bg-white/[0.06]' : 'opacity-50'
                    }`}
                  >
                    <div className="text-2xl">{t.icon}</div>
                    <h3 className="mt-2 font-medium text-gray-100">{t.name}</h3>
                    <p className="mt-1 text-sm text-gray-500">{t.description}</p>
                  </div>
                )
                return t.ready ? (
                  <Link key={t.id} to={t.path}>
                    {card}
                  </Link>
                ) : (
                  <div key={t.id} className="cursor-not-allowed">
                    {card}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
