import { useState } from 'react'
import MediaTool, { inputName } from '../../components/MediaTool'
import { withExtension } from '../../lib/files'

/** Accepts "mm:ss", "h:mm:ss" or plain seconds; returns seconds or null. */
function toSeconds(v: string): number | null {
  const s = v.trim()
  if (!s) return null
  if (/^\d+(\.\d+)?$/.test(s)) return parseFloat(s)
  const parts = s.split(':').map((p) => p.trim())
  if (parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null
  return parts.reduce((acc, p) => acc * 60 + parseFloat(p), 0)
}

export default function VideoTrim() {
  const [start, setStart] = useState('0:00')
  const [end, setEnd] = useState('')

  const startSec = toSeconds(start)
  const endSec = toSeconds(end)
  const valid = startSec !== null && endSec !== null && endSec > startSec

  return (
    <MediaTool
      title="Trim Video"
      icon="✂️"
      description="Cut a clip between two timestamps. No re-encode — fast and lossless."
      accept="video/*"
      hint="One video file"
      runLabel="Trim & download"
      options={() => (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400">Start (mm:ss)</label>
            <input
              value={start}
              onChange={(e) => setStart(e.target.value)}
              placeholder="0:00"
              className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
            />
          </div>
          <div>
            <label className="text-sm text-gray-400">End (mm:ss)</label>
            <input
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              placeholder="1:30"
              className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
            />
          </div>
          {!valid && (end || start !== '0:00') && (
            <p className="col-span-2 text-xs text-amber-400">
              End must be after start (use mm:ss or seconds).
            </p>
          )}
        </div>
      )}
      buildJob={(file) => {
        if (!valid || startSec === null || endSec === null) return null
        const ext = file.name.match(/\.([^.]+)$/)?.[1] ?? 'mp4'
        const out = `out.${ext}`
        return {
          // Input seek + duration, stream copy for speed.
          args: [
            '-ss',
            String(startSec),
            '-i',
            inputName(file),
            '-t',
            String(endSec - startSec),
            '-c',
            'copy',
            out,
          ],
          output: out,
          outName: withExtension(file.name, `clip.${ext}`),
          mime: file.type || 'video/mp4',
        }
      }}
    />
  )
}
