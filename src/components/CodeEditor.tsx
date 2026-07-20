import { useEffect, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import type { Extension } from '@codemirror/state'
import { json } from '@codemirror/lang-json'
import { yaml } from '@codemirror/lang-yaml'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { oneDark } from '@codemirror/theme-one-dark'
import { getTheme, type Theme } from '../lib/theme'

export type EditorLang =
  | 'json'
  | 'yaml'
  | 'javascript'
  | 'typescript'
  | 'html'
  | 'css'
  | 'text'

function langExt(l: EditorLang): Extension[] {
  switch (l) {
    case 'json':
      return [json()]
    case 'yaml':
      return [yaml()]
    case 'javascript':
      return [javascript()]
    case 'typescript':
      return [javascript({ typescript: true })]
    case 'html':
      return [html()]
    case 'css':
      return [css()]
    default:
      return []
  }
}

/** Track the app theme by observing the data-theme attribute on <html>. */
function useAppTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(getTheme())
  useEffect(() => {
    const el = document.documentElement
    const obs = new MutationObserver(() => {
      setTheme(el.getAttribute('data-theme') === 'light' ? 'light' : 'dark')
    })
    obs.observe(el, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])
  return theme
}

/**
 * Syntax-highlighted code box built on CodeMirror. Drop-in replacement for the
 * plain <textarea>s used across the data/dev tools — same border + focus ring.
 */
export default function CodeEditor({
  value,
  onChange,
  language = 'text',
  readOnly = false,
  height = '240px',
  placeholder,
}: {
  value: string
  onChange?: (v: string) => void
  language?: EditorLang
  readOnly?: boolean
  height?: string
  placeholder?: string
}) {
  const theme = useAppTheme()
  return (
    <div className="overflow-hidden rounded-lg border border-white/15 bg-white/5 focus-within:border-violet-400">
      <CodeMirror
        value={value}
        onChange={onChange}
        theme={theme === 'dark' ? oneDark : 'light'}
        extensions={langExt(language)}
        height={height}
        editable={!readOnly}
        readOnly={readOnly}
        placeholder={placeholder}
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLine: !readOnly,
          highlightActiveLineGutter: !readOnly,
        }}
      />
    </div>
  )
}
