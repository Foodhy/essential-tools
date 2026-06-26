import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

const WORDS =
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(
    ' ',
  )

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function word(): string {
  return WORDS[rand(0, WORDS.length - 1)]
}

function sentence(): string {
  const len = rand(6, 12)
  const w = Array.from({ length: len }, word).join(' ')
  return w[0].toUpperCase() + w.slice(1) + '.'
}

function paragraph(): string {
  const target = rand(30, 60)
  const sentences: string[] = []
  let count = 0
  while (count < target) {
    const s = sentence()
    sentences.push(s)
    count += s.split(' ').length
  }
  return sentences.join(' ')
}

export default function LoremIpsum() {
  const [count, setCount] = useState(3)
  const [output, setOutput] = useState<string[]>([])

  function generate() {
    setOutput(Array.from({ length: count }, paragraph))
  }

  return (
    <ToolLayout title="Lorem Ipsum Generator" icon="📝" description="Generate placeholder text on your device.">
      <div className="flex items-center gap-3">
        <label className="text-sm text-gray-400">Paragraphs: {count}</label>
        <input
          type="range"
          min={1}
          max={20}
          value={count}
          onChange={(e) => setCount(parseInt(e.target.value, 10))}
          className="flex-1 accent-violet-500"
        />
      </div>

      <button
        onClick={generate}
        className="mt-4 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500"
      >
        Generate
      </button>

      {output.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">{output.length} paragraphs</label>
            <button
              onClick={() => navigator.clipboard.writeText(output.join('\n\n'))}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              Copy
            </button>
          </div>
          <div className="mt-2 max-h-96 space-y-3 overflow-auto rounded-lg bg-black/40 p-3 text-sm text-gray-200">
            {output.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      )}
    </ToolLayout>
  )
}
