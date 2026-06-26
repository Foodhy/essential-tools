import { useMemo, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

export default function WordCount() {
  const [text, setText] = useState('')

  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    const chars = text.length
    const charsNoSpace = text.replace(/\s/g, '').length
    const lines = text ? text.split('\n').length : 0
    const sentences = (text.match(/[.!?]+(\s|$)/g) || []).length
    const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).length : 0
    // ~200 wpm reading speed.
    const readSec = Math.round((words / 200) * 60)
    return { words, chars, charsNoSpace, lines, sentences, paragraphs, readSec }
  }, [text])

  const cards: { label: string; value: string | number }[] = [
    { label: 'Words', value: stats.words },
    { label: 'Characters', value: stats.chars },
    { label: 'Characters (no spaces)', value: stats.charsNoSpace },
    { label: 'Sentences', value: stats.sentences },
    { label: 'Paragraphs', value: stats.paragraphs },
    { label: 'Lines', value: stats.lines },
    {
      label: 'Reading time',
      value: stats.readSec < 60 ? `${stats.readSec}s` : `${Math.round(stats.readSec / 60)}m`,
    },
  ]

  return (
    <ToolLayout
      title="Word & Character Counter"
      icon="🔢"
      description="Live counts for words, characters, sentences and reading time."
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder="Start typing or paste text…"
        className="w-full resize-y rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
      />
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg bg-white/5 px-3 py-3 text-center">
            <p className="text-2xl font-semibold text-violet-300">{c.value}</p>
            <p className="mt-1 text-xs text-gray-500">{c.label}</p>
          </div>
        ))}
      </div>
    </ToolLayout>
  )
}
