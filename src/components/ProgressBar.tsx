interface ProgressBarProps {
  /** 0..1, or omit/undefined for an indeterminate bar. */
  value?: number
  label?: string
}

export default function ProgressBar({ value, label }: ProgressBarProps) {
  const indeterminate = value === undefined
  const pct = Math.round((value ?? 0) * 100)
  return (
    <div className="w-full">
      {label && <p className="mb-1 text-sm text-gray-400">{label}</p>}
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full bg-violet-500 transition-all ${
            indeterminate ? 'animate-pulse w-1/3' : ''
          }`}
          style={indeterminate ? undefined : { width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
