import { useMemo, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

type Op = { type: 'eq' | 'add' | 'del'; line: string }

/** Line-based LCS diff. Returns an ordered list of equal/added/removed lines. */
function diffLines(a: string[], b: string[]): Op[] {
  const n = a.length
  const m = b.length
  // LCS length table.
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])

  const ops: Op[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ type: 'eq', line: a[i] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'del', line: a[i++] })
    } else {
      ops.push({ type: 'add', line: b[j++] })
    }
  }
  while (i < n) ops.push({ type: 'del', line: a[i++] })
  while (j < m) ops.push({ type: 'add', line: b[j++] })
  return ops
}

export default function TextDiff() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')

  const ops = useMemo(
    () => (left || right ? diffLines(left.split('\n'), right.split('\n')) : []),
    [left, right],
  )
  const added = ops.filter((o) => o.type === 'add').length
  const removed = ops.filter((o) => o.type === 'del').length

  return (
    <ToolLayout title="Text Diff" icon="🔀" description="Compare two texts line by line.">
      <div className="grid grid-cols-2 gap-3">
        <textarea
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          rows={8}
          placeholder="Original…"
          className="w-full resize-y rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
        <textarea
          value={right}
          onChange={(e) => setRight(e.target.value)}
          rows={8}
          placeholder="Changed…"
          className="w-full resize-y rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
      </div>

      {ops.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-sm text-gray-400">
            <span className="text-green-400">+{added}</span>{' '}
            <span className="text-red-400">−{removed}</span>
          </p>
          <pre className="max-h-96 overflow-auto rounded-lg bg-black/40 p-3 font-mono text-sm leading-relaxed">
            {ops.map((o, i) => (
              <div
                key={i}
                className={
                  o.type === 'add'
                    ? 'bg-green-500/15 text-green-300'
                    : o.type === 'del'
                      ? 'bg-red-500/15 text-red-300'
                      : 'text-gray-400'
                }
              >
                {o.type === 'add' ? '+ ' : o.type === 'del' ? '- ' : '  '}
                {o.line || ' '}
              </div>
            ))}
          </pre>
        </div>
      )}
    </ToolLayout>
  )
}
