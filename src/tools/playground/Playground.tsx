import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CodeMirror from '@uiw/react-codemirror'
import { html as htmlLang } from '@codemirror/lang-html'
import { css as cssLang } from '@codemirror/lang-css'
import { javascript as jsLang } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import ThemeToggle from '../../components/ThemeToggle'
import { downloadBlob } from '../../lib/files'
import { getTheme, type Theme } from '../../lib/theme'

const SAMPLE_HTML = `<h1>Hello 👋</h1>
<p>Edit the HTML, CSS and JS on the left.</p>
<button id="btn">Click me</button>
<p id="out"></p>
`

const SAMPLE_CSS = `body {
  font-family: system-ui, sans-serif;
  padding: 2rem;
  color: #222;
}
h1 { color: #7c3aed; }
button {
  padding: 0.5rem 1rem;
  border: 0;
  border-radius: 8px;
  background: #7c3aed;
  color: #fff;
  cursor: pointer;
}
`

const SAMPLE_JS = `const btn = document.getElementById('btn')
let n = 0
btn.addEventListener('click', () => {
  n++
  document.getElementById('out').textContent = 'Clicked ' + n + ' times'
})
`

type PanelKey = 'html' | 'css' | 'js'

const PANELS: { key: PanelKey; label: string; icon: string }[] = [
  { key: 'html', label: 'HTML', icon: '📄' },
  { key: 'css', label: 'CSS', icon: '🎨' },
  { key: 'js', label: 'JS', icon: '⚡' },
]

/** Track the current app theme by observing the data-theme attribute on <html>. */
function useAppTheme(): Theme {
  const [theme, setThemeState] = useState<Theme>(getTheme())
  useEffect(() => {
    const el = document.documentElement
    const obs = new MutationObserver(() => {
      setThemeState(el.getAttribute('data-theme') === 'light' ? 'light' : 'dark')
    })
    obs.observe(el, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])
  return theme
}

function buildDoc(html: string, css: string, js: string): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>${css}</style>
</head>
<body>
${html}
<script>${js}<\/script>
</body>
</html>`
}

export default function Playground() {
  const [html, setHtml] = useState(SAMPLE_HTML)
  const [css, setCss] = useState(SAMPLE_CSS)
  const [js, setJs] = useState(SAMPLE_JS)
  const theme = useAppTheme()

  // Which panels are expanded (accordion — several can be open at once).
  const [open, setOpen] = useState<Record<PanelKey, boolean>>({
    html: true,
    css: true,
    js: true,
  })

  const [sidebarWidth, setSidebarWidth] = useState(420)
  const [collapsed, setCollapsed] = useState(false)
  // Which editor is opened full-screen for comfortable editing (null = none).
  const [maximized, setMaximized] = useState<PanelKey | null>(null)

  // Close the full-screen editor with Escape.
  useEffect(() => {
    if (!maximized) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMaximized(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [maximized])

  // Debounce the assembled document so the iframe doesn't remount on every keystroke.
  const doc = useMemo(() => buildDoc(html, css, js), [html, css, js])
  const [debouncedDoc, setDebouncedDoc] = useState(doc)
  useEffect(() => {
    const t = setTimeout(() => setDebouncedDoc(doc), 350)
    return () => clearTimeout(t)
  }, [doc])

  // Drag-to-resize the sidebar.
  const dragging = useRef(false)
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    dragging.current = true
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }, [])
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging.current) return
    const w = Math.min(Math.max(e.clientX, 240), window.innerWidth - 320)
    setSidebarWidth(w)
  }, [])
  const onPointerUp = useCallback((e: React.PointerEvent) => {
    dragging.current = false
    ;(e.target as HTMLElement).releasePointerCapture(e.pointerId)
  }, [])

  const cmTheme = theme === 'dark' ? oneDark : 'light'
  const values: Record<PanelKey, string> = { html, css, js }
  const setters: Record<PanelKey, (v: string) => void> = {
    html: setHtml,
    css: setCss,
    js: setJs,
  }
  const extensions: Record<PanelKey, ReturnType<typeof htmlLang>[]> = {
    html: [htmlLang()],
    css: [cssLang()],
    js: [jsLang()],
  }

  return (
    <div className="flex h-screen flex-col bg-white/[0.02]">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-sm text-violet-400 hover:text-violet-300">
            ← All tools
          </Link>
          <span className="flex items-center gap-2 text-sm font-medium text-gray-100">
            <span className="text-lg">🧩</span> Code Playground
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100"
          >
            {collapsed ? '◧ Show code' : '◨ Hide code'}
          </button>
          <button
            onClick={() =>
              downloadBlob(new Blob([doc], { type: 'text/html' }), 'playground.html')
            }
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-500"
          >
            Download .html
          </button>
          <ThemeToggle />
        </div>
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        {!collapsed && (
          <div
            className="flex flex-col overflow-y-auto border-r border-white/10 bg-black/20"
            style={{ width: sidebarWidth, flex: '0 0 auto' }}
          >
            {PANELS.map(({ key, label, icon }) => (
              <div key={key} className="border-b border-white/10">
                <div className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium text-gray-200 hover:bg-white/5">
                  <button
                    onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
                    className="flex flex-1 items-center gap-2 text-left"
                  >
                    <span>{icon}</span> {label}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setMaximized(key)}
                      title={`Edit ${label} full screen`}
                      aria-label={`Edit ${label} full screen`}
                      className="text-gray-500 hover:text-gray-200"
                    >
                      ⤢
                    </button>
                    <button
                      onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
                      className="text-xs text-gray-500 hover:text-gray-200"
                    >
                      {open[key] ? '▾' : '▸'}
                    </button>
                  </div>
                </div>
                {open[key] && (
                  <CodeMirror
                    value={values[key]}
                    onChange={setters[key]}
                    theme={cmTheme}
                    extensions={extensions[key]}
                    height="240px"
                    basicSetup={{ lineNumbers: true, foldGutter: false }}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Resize handle */}
        {!collapsed && (
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            className="w-1.5 cursor-col-resize bg-white/5 hover:bg-violet-500/50"
            style={{ flex: '0 0 auto' }}
          />
        )}

        {/* Preview */}
        <div className="min-w-0 flex-1 bg-white">
          <iframe
            title="preview"
            srcDoc={debouncedDoc}
            sandbox="allow-scripts allow-modals allow-forms allow-popups"
            className="h-full w-full border-0"
          />
        </div>
      </div>

      {/* Full-screen editor for one language */}
      {maximized && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#0a0a0f]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
            <span className="flex items-center gap-2 text-sm font-medium text-gray-100">
              <span className="text-lg">
                {PANELS.find((p) => p.key === maximized)?.icon}
              </span>
              {PANELS.find((p) => p.key === maximized)?.label} — full screen
            </span>
            <button
              onClick={() => setMaximized(null)}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 hover:border-white/30 hover:text-gray-100"
            >
              ✕ Close (Esc)
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <CodeMirror
              value={values[maximized]}
              onChange={setters[maximized]}
              theme={cmTheme}
              extensions={extensions[maximized]}
              height="100%"
              className="h-full"
              basicSetup={{ lineNumbers: true, foldGutter: true }}
              autoFocus
            />
          </div>
        </div>
      )}
    </div>
  )
}
