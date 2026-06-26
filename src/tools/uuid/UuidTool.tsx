import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

export default function UuidTool() {
  const [count, setCount] = useState(5)
  const [uuids, setUuids] = useState<string[]>([])

  function generate() {
    setUuids(Array.from({ length: count }, () => crypto.randomUUID()))
  }

  return (
    <ToolLayout title="UUID Generator" icon="🆔" description="Generate random v4 UUIDs (RFC 4122).">
      <div className="flex items-center gap-3">
        <label className="text-sm text-gray-400">How many: {count}</label>
        <input
          type="range"
          min={1}
          max={50}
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

      {uuids.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">{uuids.length} UUIDs</label>
            <button
              onClick={() => navigator.clipboard.writeText(uuids.join('\n'))}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              Copy all
            </button>
          </div>
          <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
            {uuids.join('\n')}
          </pre>
        </div>
      )}
    </ToolLayout>
  )
}
