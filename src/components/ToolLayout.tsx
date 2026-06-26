import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface ToolLayoutProps {
  title: string
  icon: string
  description: string
  children: ReactNode
}

export default function ToolLayout({ title, icon, description, children }: ToolLayoutProps) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link to="/" className="text-sm text-violet-400 hover:text-violet-300">
        ← All tools
      </Link>
      <header className="mt-4 mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-white">
          <span className="text-3xl">{icon}</span>
          {title}
        </h1>
        <p className="mt-1 text-gray-400">{description}</p>
      </header>
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">{children}</div>
      <p className="mt-6 text-center text-xs text-gray-600">
        🔒 Processed entirely on your device. Nothing is uploaded.
      </p>
    </div>
  )
}
