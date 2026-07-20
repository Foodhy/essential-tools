import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'
import CodeEditor from '../../components/CodeEditor'

/* ------------------------------------------------------------------ *
 * Diff model
 * ------------------------------------------------------------------ */

type Status = 'added' | 'removed' | 'changed' | 'unchanged'

interface DiffNode {
  path: string
  label: string // key or array index (string); '' for the root
  status: Status
  container: boolean
  containerType?: 'object' | 'array'
  left?: unknown
  right?: unknown
  hasLeft: boolean
  hasRight: boolean
  children?: DiffNode[]
}

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object'
}

/** Recursively diff two parsed JSON values into a tree. */
function build(
  path: string,
  label: string,
  hasLeft: boolean,
  left: unknown,
  hasRight: boolean,
  right: unknown,
): DiffNode {
  if (hasLeft && !hasRight)
    return { path, label, status: 'removed', container: false, left, hasLeft: true, hasRight: false }
  if (!hasLeft && hasRight)
    return { path, label, status: 'added', container: false, right, hasLeft: false, hasRight: true }

  const lObj = isObj(left)
  const rObj = isObj(right)

  // Two containers of the same kind → recurse.
  if (lObj && rObj && Array.isArray(left) === Array.isArray(right)) {
    const containerType = Array.isArray(left) ? 'array' : 'object'
    const children: DiffNode[] = []
    let status: Status = 'unchanged'

    if (containerType === 'array') {
      const la = left as unknown as unknown[]
      const ra = right as unknown as unknown[]
      const max = Math.max(la.length, ra.length)
      for (let i = 0; i < max; i++) {
        const c = build(`${path}[${i}]`, String(i), i < la.length, la[i], i < ra.length, ra[i])
        children.push(c)
        if (c.status !== 'unchanged') status = 'changed'
      }
    } else {
      const lo = left as Record<string, unknown>
      const ro = right as Record<string, unknown>
      const keys: string[] = Object.keys(lo)
      for (const k of Object.keys(ro)) if (!(k in lo)) keys.push(k)
      for (const k of keys) {
        const c = build(`${path}.${k}`, k, k in lo, lo[k], k in ro, ro[k])
        children.push(c)
        if (c.status !== 'unchanged') status = 'changed'
      }
    }
    return {
      path,
      label,
      status,
      container: true,
      containerType,
      left,
      right,
      hasLeft: true,
      hasRight: true,
      children,
    }
  }

  // Primitives (or a type mismatch) → compare directly.
  const equal = !lObj && !rObj && left === right
  return {
    path,
    label,
    status: equal ? 'unchanged' : 'changed',
    container: false,
    left,
    right,
    hasLeft: true,
    hasRight: true,
  }
}

interface Counts {
  added: number
  removed: number
  changed: number
}

function countChanges(node: DiffNode, acc: Counts) {
  if (node.status === 'added') return void acc.added++
  if (node.status === 'removed') return void acc.removed++
  if (node.container) {
    node.children?.forEach((c) => countChanges(c, acc))
  } else if (node.status === 'changed') {
    acc.changed++
  }
}

/* ------------------------------------------------------------------ *
 * Search
 * ------------------------------------------------------------------ */

function leafText(node: DiffNode): string {
  const parts: string[] = []
  if (node.hasLeft) parts.push(fmt(node.left))
  if (node.hasRight) parts.push(fmt(node.right))
  return parts.join(' ')
}

/** Collect matched node paths (in render order) and every path on a match branch. */
function collectMatches(
  node: DiffNode,
  q: string,
  ordered: string[],
  onPath: Set<string>,
): boolean {
  const selfMatch =
    node.label.toLowerCase().includes(q) ||
    (!node.container && leafText(node).toLowerCase().includes(q))

  let childOnPath = false
  if (node.children) {
    for (const c of node.children) {
      if (collectMatches(c, q, ordered, onPath)) childOnPath = true
    }
  }
  if (selfMatch) ordered.push(node.path)
  const on = selfMatch || childOnPath
  if (on) onPath.add(node.path)
  return on
}

/* ------------------------------------------------------------------ *
 * Rendering helpers
 * ------------------------------------------------------------------ */

function fmt(v: unknown): string {
  if (typeof v === 'string') return v
  return JSON.stringify(v)
}

/** Split text around case-insensitive matches of q, wrapping hits in <mark>. */
function highlight(text: string, q: string) {
  if (!q) return text
  const lower = text.toLowerCase()
  const out: React.ReactNode[] = []
  let i = 0
  let n = 0
  while (i < text.length) {
    const idx = lower.indexOf(q, i)
    if (idx === -1) {
      out.push(text.slice(i))
      break
    }
    if (idx > i) out.push(text.slice(i, idx))
    out.push(
      <mark key={n++} className="rounded bg-amber-300/40 text-inherit">
        {text.slice(idx, idx + q.length)}
      </mark>,
    )
    i = idx + q.length
  }
  return out
}

function ValueSpan({ v, q }: { v: unknown; q: string }) {
  if (typeof v === 'string')
    return <span className="text-emerald-400">"{highlight(v, q)}"</span>
  if (typeof v === 'number') return <span className="text-sky-400">{highlight(String(v), q)}</span>
  if (typeof v === 'boolean')
    return <span className="text-amber-400">{highlight(String(v), q)}</span>
  if (v === null) return <span className="text-gray-500">null</span>
  // Object/array shown inline (only happens on a type mismatch).
  return <span className="text-gray-400">{highlight(JSON.stringify(v), q)}</span>
}

const STATUS_STYLE: Record<Status, { row: string; sign: string; signColor: string }> = {
  added: { row: 'bg-emerald-500/10', sign: '+', signColor: 'text-emerald-400' },
  removed: { row: 'bg-rose-500/10', sign: '−', signColor: 'text-rose-400' },
  changed: { row: 'bg-amber-500/10', sign: '~', signColor: 'text-amber-400' },
  unchanged: { row: '', sign: '', signColor: '' },
}

/* ------------------------------------------------------------------ *
 * Tree node component
 * ------------------------------------------------------------------ */

function TreeNode({
  node,
  depth,
  q,
  onPath,
  collapsed,
  toggle,
  activePath,
  registerRef,
}: {
  node: DiffNode
  depth: number
  q: string
  onPath: Set<string>
  collapsed: Set<string>
  toggle: (path: string) => void
  activePath: string | null
  registerRef: (path: string, el: HTMLDivElement | null) => void
}) {
  const searching = q.length > 0
  const st = STATUS_STYLE[node.status]
  const forcedOpen = searching && onPath.has(node.path)
  const expanded = forcedOpen || !collapsed.has(node.path)
  const isActive = activePath === node.path
  // When searching, hide entire branches that contain no match.
  if (searching && !onPath.has(node.path)) return null

  const indent = { paddingLeft: depth * 16 + 8 }
  const label =
    node.label !== ''
      ? highlight(node.label, q)
      : node.containerType === 'array'
        ? '[root]'
        : '{root}'

  return (
    <div>
      <div
        ref={(el) => registerRef(node.path, el)}
        className={`flex items-start gap-1 rounded px-1 font-mono text-xs leading-6 ${st.row} ${
          isActive ? 'ring-1 ring-violet-400' : ''
        }`}
        style={indent}
      >
        <span className={`w-3 shrink-0 ${st.signColor}`}>{st.sign}</span>

        {node.container ? (
          <>
            <button
              onClick={() => toggle(node.path)}
              className="shrink-0 text-gray-500 hover:text-gray-200"
              aria-label={expanded ? 'Collapse' : 'Expand'}
            >
              {expanded ? '▾' : '▸'}
            </button>
            <span className="text-gray-200">{label}</span>
            <span className="text-gray-600">
              {node.containerType === 'array' ? '[' : '{'}
              {!expanded && (
                <span className="text-gray-500">
                  {node.children?.length ?? 0}
                  {node.containerType === 'array' ? ']' : '}'}
                </span>
              )}
            </span>
          </>
        ) : (
          <>
            <span className="w-3 shrink-0" />
            <span className="text-violet-300">{label}:</span>
            {node.status === 'changed' && node.hasLeft && node.hasRight ? (
              <span>
                <span className="rounded bg-rose-500/15 px-1 line-through decoration-rose-400/60">
                  <ValueSpan v={node.left} q={q} />
                </span>
                <span className="mx-1 text-gray-500">→</span>
                <span className="rounded bg-emerald-500/15 px-1">
                  <ValueSpan v={node.right} q={q} />
                </span>
              </span>
            ) : node.status === 'removed' ? (
              <ValueSpan v={node.left} q={q} />
            ) : node.status === 'added' ? (
              <ValueSpan v={node.right} q={q} />
            ) : (
              <ValueSpan v={node.hasRight ? node.right : node.left} q={q} />
            )}
          </>
        )}
      </div>

      {node.container && expanded && node.children && (
        <div>
          {node.children.map((c) => (
            <TreeNode
              key={c.path}
              node={c}
              depth={depth + 1}
              q={q}
              onPath={onPath}
              collapsed={collapsed}
              toggle={toggle}
              activePath={activePath}
              registerRef={registerRef}
            />
          ))}
          <div
            className="font-mono text-xs leading-6 text-gray-600"
            style={{ paddingLeft: depth * 16 + 8 + 24 }}
          >
            {node.containerType === 'array' ? ']' : '}'}
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * Sample data
 * ------------------------------------------------------------------ */

const SAMPLE_LEFT = `{
  "name": "Ada Lovelace",
  "age": 36,
  "active": true,
  "roles": ["admin", "editor"],
  "address": { "city": "London", "zip": "SW1" },
  "legacyField": "remove me"
}`

const SAMPLE_RIGHT = `{
  "name": "Ada Lovelace",
  "age": 37,
  "active": false,
  "roles": ["admin", "owner"],
  "address": { "city": "London", "zip": "SW1A", "country": "UK" }
}`

/* ------------------------------------------------------------------ *
 * Main component
 * ------------------------------------------------------------------ */

function parse(text: string): { value?: unknown; error?: string } {
  const t = text.trim()
  if (!t) return { value: undefined }
  try {
    return { value: JSON.parse(t) }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export default function JsonDiff() {
  const [leftText, setLeftText] = useState(SAMPLE_LEFT)
  const [rightText, setRightText] = useState(SAMPLE_RIGHT)
  const [search, setSearch] = useState('')
  const [hideInputs, setHideInputs] = useState(false)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [matchIdx, setMatchIdx] = useState(0)

  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const registerRef = (path: string, el: HTMLDivElement | null) => {
    if (el) rowRefs.current.set(path, el)
    else rowRefs.current.delete(path)
  }

  const left = useMemo(() => parse(leftText), [leftText])
  const right = useMemo(() => parse(rightText), [rightText])
  const compareMode = right.value !== undefined

  // Build the diff tree. In viewer mode (no B) compare A with itself.
  const tree = useMemo(() => {
    if (left.value === undefined) return null
    const r = compareMode ? right.value : left.value
    return build('root', '', true, left.value, true, r)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left.value, right.value, compareMode])

  const counts = useMemo(() => {
    const acc: Counts = { added: 0, removed: 0, changed: 0 }
    if (tree && compareMode) countChanges(tree, acc)
    return acc
  }, [tree, compareMode])

  const q = search.trim().toLowerCase()
  const { ordered, onPath } = useMemo(() => {
    const ordered: string[] = []
    const onPath = new Set<string>()
    if (tree && q) collectMatches(tree, q, ordered, onPath)
    return { ordered, onPath }
  }, [tree, q])

  // Reset the active match when the query changes.
  useEffect(() => {
    setMatchIdx(0)
  }, [q])

  const activePath = ordered.length ? ordered[Math.min(matchIdx, ordered.length - 1)] : null
  useEffect(() => {
    if (!activePath) return
    rowRefs.current.get(activePath)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [activePath])

  const toggle = (path: string) =>
    setCollapsed((s) => {
      const n = new Set(s)
      if (n.has(path)) n.delete(path)
      else n.add(path)
      return n
    })

  const formatBoth = () => {
    if (left.value !== undefined) setLeftText(JSON.stringify(left.value, null, 2))
    if (right.value !== undefined) setRightText(JSON.stringify(right.value, null, 2))
  }
  const swap = () => {
    setLeftText(rightText)
    setRightText(leftText)
  }
  const step = (dir: 1 | -1) =>
    setMatchIdx((i) => (ordered.length ? (i + dir + ordered.length) % ordered.length : 0))

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <div className="flex items-center justify-between pt-4">
        <Link to="/" className="text-sm text-violet-400 hover:text-violet-300">
          ← All tools
        </Link>
        <ThemeToggle />
      </div>
      <header className="mt-4 mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-100">
          <span className="text-3xl">🧬</span> JSON Diff &amp; Viewer
        </h1>
        <p className="mt-1 text-gray-400">
          Explore a JSON tree, search keys &amp; values, or paste a second JSON to compare changes.
        </p>
      </header>

      {/* Inputs */}
      {!hideInputs && (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-400">Original (A)</label>
            <CodeEditor
              value={leftText}
              onChange={setLeftText}
              language="json"
              height="220px"
              placeholder="Paste JSON…"
            />
            {left.error && <p className="mt-1 text-xs text-rose-400">⚠ {left.error}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-400">
              Compare (B) — optional
            </label>
            <CodeEditor
              value={rightText}
              onChange={setRightText}
              language="json"
              height="220px"
              placeholder="Paste a second JSON to diff…"
            />
            {right.error && <p className="mt-1 text-xs text-rose-400">⚠ {right.error}</p>}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search keys & values…"
            className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 pr-24 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-violet-400"
          />
          {q && (
            <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xs text-gray-400">
              <span>{ordered.length ? `${matchIdx + 1}/${ordered.length}` : '0'}</span>
              <button
                onClick={() => step(-1)}
                disabled={!ordered.length}
                className="rounded px-1 hover:bg-white/10 disabled:opacity-40"
              >
                ◀
              </button>
              <button
                onClick={() => step(1)}
                disabled={!ordered.length}
                className="rounded px-1 hover:bg-white/10 disabled:opacity-40"
              >
                ▶
              </button>
            </div>
          )}
        </div>
        <button
          onClick={formatBoth}
          className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100"
        >
          Format
        </button>
        <button
          onClick={swap}
          className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100"
        >
          ⇄ Swap
        </button>
        <button
          onClick={() => setHideInputs((h) => !h)}
          className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100"
        >
          {hideInputs ? 'Show inputs' : 'Hide inputs'}
        </button>
      </div>

      {/* Summary */}
      {compareMode && tree && (
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <span className="text-emerald-400">+{counts.added} added</span>
          <span className="text-rose-400">−{counts.removed} removed</span>
          <span className="text-amber-400">~{counts.changed} changed</span>
          {counts.added + counts.removed + counts.changed === 0 && (
            <span className="text-gray-400">Identical ✓</span>
          )}
        </div>
      )}

      {/* Tree */}
      <div className="mt-3 max-h-[70vh] overflow-auto rounded-xl border border-white/10 bg-black/30 p-3">
        {!tree ? (
          <p className="p-4 text-sm text-gray-500">
            {left.error ? 'Fix the JSON in A to see the tree.' : 'Paste JSON in A to begin.'}
          </p>
        ) : q && ordered.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">No matches for “{search.trim()}”.</p>
        ) : (
          <Fragment>
            <TreeNode
              node={tree}
              depth={0}
              q={q}
              onPath={onPath}
              collapsed={collapsed}
              toggle={toggle}
              activePath={activePath}
              registerRef={registerRef}
            />
          </Fragment>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-gray-600">
        🔒 Processed entirely on your device. Nothing is uploaded.
      </p>
    </div>
  )
}
