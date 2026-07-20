import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'

type FieldSpec = {
  values: number[]
  isWildcard: boolean
  raw: string
}

type ParsedCron = {
  minute: FieldSpec
  hour: FieldSpec
  dayOfMonth: FieldSpec
  month: FieldSpec
  dayOfWeek: FieldSpec
}

type ParseResult =
  | { ok: true; cron: ParsedCron }
  | { ok: false; error: string }

const FIELD_RANGES: { min: number; max: number; name: string }[] = [
  { min: 0, max: 59, name: 'minute' },
  { min: 0, max: 23, name: 'hour' },
  { min: 1, max: 31, name: 'day-of-month' },
  { min: 1, max: 12, name: 'month' },
  { min: 0, max: 6, name: 'day-of-week' },
]

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const DAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
]

function parseField(raw: string, min: number, max: number, fieldName: string): FieldSpec | string {
  const trimmed = raw.trim()
  if (trimmed === '') return `Empty ${fieldName} field`

  const isWildcard = trimmed === '*' || /^\*\/\d+$/.test(trimmed)
  const set = new Set<number>()

  for (const part of trimmed.split(',')) {
    const token = part.trim()
    if (token === '') return `Invalid ${fieldName} field`

    let stepStr: string | undefined
    let rangeStr = token
    const slashIdx = token.indexOf('/')
    if (slashIdx !== -1) {
      rangeStr = token.slice(0, slashIdx)
      stepStr = token.slice(slashIdx + 1)
    }

    let step = 1
    if (stepStr !== undefined) {
      if (!/^\d+$/.test(stepStr)) return `Invalid step in ${fieldName} field`
      step = Number(stepStr)
      if (step <= 0) return `Invalid step in ${fieldName} field`
    }

    let lo: number
    let hi: number
    if (rangeStr === '*') {
      lo = min
      hi = max
    } else if (rangeStr.includes('-')) {
      const [aStr, bStr] = rangeStr.split('-')
      if (!/^\d+$/.test(aStr) || !/^\d+$/.test(bStr)) return `Invalid range in ${fieldName} field`
      lo = Number(aStr)
      hi = Number(bStr)
      if (lo > hi) return `Invalid range in ${fieldName} field`
    } else {
      if (!/^\d+$/.test(rangeStr)) return `Invalid value in ${fieldName} field`
      lo = Number(rangeStr)
      hi = lo
    }

    if (lo < min || hi > max) return `${fieldName} value out of range (${min}-${max})`

    for (let v = lo; v <= hi; v += step) set.add(v)
  }

  const values = Array.from(set).sort((a, b) => a - b)
  if (values.length === 0) return `Invalid ${fieldName} field`
  return { values, isWildcard, raw: trimmed }
}

function parseCron(expr: string): ParseResult {
  const fields = expr.trim().split(/\s+/)
  if (expr.trim() === '' || fields.length !== 5) {
    return { ok: false, error: 'Expression must have exactly 5 fields (minute hour day-of-month month day-of-week).' }
  }

  const specs: FieldSpec[] = []
  for (let i = 0; i < 5; i++) {
    const r = FIELD_RANGES[i]
    const result = parseField(fields[i], r.min, r.max, r.name)
    if (typeof result === 'string') return { ok: false, error: result }
    specs.push(result)
  }

  return {
    ok: true,
    cron: {
      minute: specs[0],
      hour: specs[1],
      dayOfMonth: specs[2],
      month: specs[3],
      dayOfWeek: specs[4],
    },
  }
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

function describeField(spec: FieldSpec, labelSingular: string): string {
  if (spec.isWildcard) {
    if (spec.raw === '*') return `every ${labelSingular}`
    const stepMatch = spec.raw.match(/^\*\/(\d+)$/)
    if (stepMatch) return `every ${stepMatch[1]} ${labelSingular}s`
  }
  if (spec.values.length === 1) return `${labelSingular} ${spec.values[0]}`
  return `${labelSingular}s ${spec.values.join(', ')}`
}

function describeCron(cron: ParsedCron): string {
  const { minute, hour, dayOfMonth, month, dayOfWeek } = cron

  const isEvery = (s: FieldSpec) => s.raw === '*'
  const single = (s: FieldSpec) => (s.values.length === 1 ? s.values[0] : null)

  // Nice phrases for common shapes.
  const minStep = minute.raw.match(/^\*\/(\d+)$/)
  if (
    minStep &&
    isEvery(hour) &&
    isEvery(dayOfMonth) &&
    isEvery(month) &&
    isEvery(dayOfWeek)
  ) {
    return `Every ${minStep[1]} minutes`
  }

  if (isEvery(minute) && isEvery(hour) && isEvery(dayOfMonth) && isEvery(month) && isEvery(dayOfWeek)) {
    return 'Every minute'
  }

  const parts: string[] = []

  // Time-of-day phrasing.
  const m = single(minute)
  const h = single(hour)
  if (m !== null && h !== null) {
    parts.push(`At ${pad2(h)}:${pad2(m)}`)
  } else {
    // minute clause
    if (minute.raw === '*') {
      parts.push('Every minute')
    } else if (minStep) {
      parts.push(`Every ${minStep[1]} minutes`)
    } else if (m !== null) {
      parts.push(`At minute ${m}`)
    } else {
      parts.push(`At ${describeField(minute, 'minute')}`)
    }
    // hour clause
    if (hour.raw === '*') {
      parts.push('past every hour')
    } else {
      const hStep = hour.raw.match(/^\*\/(\d+)$/)
      if (hStep) parts.push(`past every ${hStep[1]}th hour`)
      else if (h !== null) parts.push(`past hour ${h}`)
      else parts.push(`past ${describeField(hour, 'hour')}`)
    }
  }

  // Day-of-week clause.
  if (!isEvery(dayOfWeek)) {
    const named = dayOfWeek.values.map((d) => DAY_NAMES[d % 7]).join(', ')
    parts.push(`on ${named}`)
  }

  // Day-of-month clause.
  if (!isEvery(dayOfMonth)) {
    const dom = single(dayOfMonth)
    if (dom !== null) parts.push(`on day-of-month ${dom}`)
    else parts.push(`on ${describeField(dayOfMonth, 'day-of-month')}`)
  }

  // Month clause.
  if (!isEvery(month)) {
    const mo = single(month)
    if (mo !== null) parts.push(`in ${MONTH_NAMES[mo - 1]}`)
    else parts.push(`in ${month.values.map((v) => MONTH_NAMES[v - 1]).join(', ')}`)
  }

  return parts.join(' ')
}

function matches(cron: ParsedCron, date: Date): boolean {
  const minute = date.getMinutes()
  const hour = date.getHours()
  const dom = date.getDate()
  const month = date.getMonth() + 1
  const dow = date.getDay()

  if (!cron.minute.values.includes(minute)) return false
  if (!cron.hour.values.includes(hour)) return false
  if (!cron.month.values.includes(month)) return false

  const domRestricted = cron.dayOfMonth.raw !== '*'
  const dowRestricted = cron.dayOfWeek.raw !== '*'

  const domMatch = cron.dayOfMonth.values.includes(dom)
  const dowMatch = cron.dayOfWeek.values.includes(dow)

  if (domRestricted && dowRestricted) {
    return domMatch || dowMatch
  }
  if (domRestricted) return domMatch
  if (dowRestricted) return dowMatch
  return true
}

const MAX_ITERATIONS = 366 * 24 * 60

function computeNextRuns(cron: ParsedCron, count: number): Date[] {
  const runs: Date[] = []
  const cursor = new Date()
  cursor.setSeconds(0, 0)
  cursor.setMinutes(cursor.getMinutes() + 1)

  for (let i = 0; i < MAX_ITERATIONS && runs.length < count; i++) {
    if (matches(cron, cursor)) {
      runs.push(new Date(cursor))
    }
    cursor.setMinutes(cursor.getMinutes() + 1)
  }

  return runs
}

function formatRun(date: Date): string {
  const y = date.getFullYear()
  const mo = pad2(date.getMonth() + 1)
  const d = pad2(date.getDate())
  const h = pad2(date.getHours())
  const mi = pad2(date.getMinutes())
  const day = DAY_NAMES[date.getDay()].slice(0, 3)
  return `${day} ${y}-${mo}-${d} ${h}:${mi}`
}

const PRESETS: { label: string; value: string }[] = [
  { label: 'Every minute', value: '* * * * *' },
  { label: 'Every 5 min', value: '*/5 * * * *' },
  { label: 'Hourly', value: '0 * * * *' },
  { label: 'Daily 09:00', value: '0 9 * * *' },
  { label: 'Weekdays 08:00', value: '0 8 * * 1-5' },
  { label: 'Monthly 1st', value: '0 0 1 * *' },
]

export default function CronBuilder() {
  const [expr, setExpr] = useState('*/5 * * * *')

  const parsed = useMemo(() => parseCron(expr), [expr])

  const description = useMemo(
    () => (parsed.ok ? describeCron(parsed.cron) : null),
    [parsed],
  )

  const nextRuns = useMemo(
    () => (parsed.ok ? computeNextRuns(parsed.cron, 5) : []),
    [parsed],
  )

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16">
      <div className="flex items-center justify-between pt-4">
        <Link to="/" className="text-sm text-violet-400 hover:text-violet-300">← All tools</Link>
        <ThemeToggle />
      </div>
      <header className="mt-4 mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-100">
          <span className="text-3xl">⏰</span> Cron Expression Builder
        </h1>
        <p className="mt-1 text-gray-400">Explain a cron schedule and preview the next runs.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => setExpr(p.value)}
            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-gray-300 hover:border-white/30 hover:text-gray-100"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <label htmlFor="cron-expr" className="mb-1 block text-xs text-gray-400">
          Cron expression (minute hour day-of-month month day-of-week)
        </label>
        <input
          id="cron-expr"
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
        />
        {!parsed.ok && <p className="mt-2 text-xs text-rose-400">{parsed.error}</p>}
      </div>

      {parsed.ok && (
        <>
          <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 text-gray-100">
            {description}
          </div>

          <div className="mt-4">
            <h2 className="mb-1 text-xs text-gray-400">Next 5 runs</h2>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-xs text-gray-200">
              {nextRuns.length === 0 ? (
                <div>No upcoming runs</div>
              ) : (
                nextRuns.map((run, i) => <div key={i}>{formatRun(run)}</div>)
              )}
            </div>
          </div>
        </>
      )}

      <p className="mt-6 text-center text-xs text-gray-600">🔒 Processed entirely on your device. Nothing is uploaded.</p>
    </div>
  )
}
