import { useState } from 'react'
import { getTheme, setTheme, type Theme } from '../lib/theme'

export default function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>(getTheme())

  function onClick(e: React.MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    const apply = () => {
      setTheme(next)
      setThemeState(next)
    }

    // Fall back to an instant switch where View Transitions / motion aren't wanted.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduce) {
      apply()
      return
    }

    // Circular reveal centred on the click, expanding to cover the viewport.
    const x = e.clientX
    const y = e.clientY
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const transition = document.startViewTransition(apply)
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`],
        },
        {
          duration: 480,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
  }

  return (
    <button
      onClick={onClick}
      aria-label="Toggle light/dark theme"
      title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
      className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 transition-colors hover:border-white/30 hover:text-gray-100"
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  )
}
