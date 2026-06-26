import { useEffect, useRef, useState } from 'react'
import { fileKind, formatDuration } from '../lib/media'

interface VideoTrimmerProps {
  file: File
  start: number
  end: number
  /** Called whenever start/end change (drag handles or set-to-playhead). */
  onChange: (start: number, end: number) => void
}

/**
 * Interactive trim UI: a video preview plus a dual-handle range over the
 * timeline. Shows the live clip length so the user sees exactly how much will
 * be cut before running. `end <= 0` means "not yet initialised" — once metadata
 * loads we default the range to the whole clip.
 */
export default function VideoTrimmer({ file, start, end, onChange }: VideoTrimmerProps) {
  const videoRef = useRef<HTMLMediaElement>(null)
  const [url, setUrl] = useState('')
  const [duration, setDuration] = useState(0)
  const [playhead, setPlayhead] = useState(0)

  useEffect(() => {
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  function seek(t: number) {
    const v = videoRef.current
    if (v) v.currentTime = Math.max(0, Math.min(t, duration || t))
  }

  const clip = Math.max(0, end - start)
  const pct = (t: number) => (duration ? (t / duration) * 100 : 0)

  const isAudio = fileKind(file) === 'audio'
  const onMeta = (e: { currentTarget: HTMLMediaElement }) => {
    const d = e.currentTarget.duration
    setDuration(d)
    if (end <= 0) onChange(0, d)
  }
  const onTime = (e: { currentTarget: HTMLMediaElement }) => setPlayhead(e.currentTarget.currentTime)

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-lg border border-white/10 bg-black/40">
        {isAudio ? (
          <audio
            ref={videoRef as React.RefObject<HTMLAudioElement>}
            src={url}
            controls
            onLoadedMetadata={onMeta}
            onTimeUpdate={onTime}
            className="w-full p-3"
          />
        ) : (
          <video
            ref={videoRef as React.RefObject<HTMLVideoElement>}
            src={url}
            controls
            onLoadedMetadata={onMeta}
            onTimeUpdate={onTime}
            className="mx-auto block max-h-72 w-auto"
          />
        )}
      </div>

      {duration > 0 && (
        <>
          {/* Timeline with start/end handles + playhead marker. */}
          <div className="relative h-10 select-none rounded-lg bg-white/5">
            <div
              className="absolute inset-y-0 rounded-lg bg-violet-500/25"
              style={{ left: `${pct(start)}%`, right: `${100 - pct(end)}%` }}
            />
            <div
              className="absolute top-0 h-full w-px bg-amber-400"
              style={{ left: `${pct(playhead)}%` }}
            />
            <RangeHandle
              value={start}
              max={duration}
              onInput={(t) => {
                const ns = Math.min(t, end - 0.1)
                onChange(ns, end)
                seek(ns)
              }}
            />
            <RangeHandle
              value={end}
              max={duration}
              onInput={(t) => {
                const ne = Math.max(t, start + 0.1)
                onChange(start, ne)
                seek(ne)
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => onChange(Math.min(playhead, end - 0.1), end)}
              className="rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-gray-200 hover:border-violet-400"
            >
              ⇤ Start at playhead
            </button>
            <button
              type="button"
              onClick={() => onChange(start, Math.max(playhead, start + 0.1))}
              className="rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-gray-200 hover:border-violet-400"
            >
              End at playhead ⇥
            </button>
            <span className="ml-auto text-gray-400">
              {formatDuration(start)} → {formatDuration(end)}
              <span className="ml-2 font-medium text-violet-300">clip {formatDuration(clip)}</span>
            </span>
          </div>
        </>
      )}
    </div>
  )
}

/** A single transparent range input acting as a draggable timeline handle. */
function RangeHandle({
  value,
  max,
  onInput,
}: {
  value: number
  max: number
  onInput: (t: number) => void
}) {
  return (
    <input
      type="range"
      min={0}
      max={max}
      step={0.05}
      value={value}
      onChange={(e) => onInput(parseFloat(e.target.value))}
      className="trim-handle absolute inset-x-0 top-1/2 h-6 w-full -translate-y-1/2 cursor-pointer appearance-none bg-transparent"
    />
  )
}
