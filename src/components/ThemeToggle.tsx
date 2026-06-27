import { useState } from 'react'
import { getTheme, toggleTheme, type Theme } from '../lib/theme'

export default function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>(getTheme())

  return (
    <button
      onClick={() => setThemeState(toggleTheme())}
      aria-label="Toggle light/dark theme"
      title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
      className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-300 transition-colors hover:border-white/30 hover:text-gray-100"
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  )
}
