import { useState } from 'react'
import MediaTool, { inputName } from '../../components/MediaTool'
import { withExtension } from '../../lib/files'

// Higher CRF = smaller file, lower quality. 23 is the x264 default.
const LEVELS = [
  { label: 'High quality', crf: 23 },
  { label: 'Balanced', crf: 28 },
  { label: 'Small file', crf: 32 },
]

const SCALES = [
  { label: 'Keep size', value: 0 },
  { label: '720p', value: 720 },
  { label: '480p', value: 480 },
]

export default function VideoCompress() {
  const [crf, setCrf] = useState(28)
  const [maxH, setMaxH] = useState(0)

  return (
    <MediaTool
      title="Compress Video"
      icon="🗜️"
      description="Shrink a video by re-encoding to H.264. Optionally scale it down."
      accept="video/*"
      hint="One video file"
      runLabel="Compress & download"
      options={() => (
        <div className="space-y-5">
          <div>
            <label className="text-sm text-gray-400">Quality / size</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {LEVELS.map((l) => (
                <button
                  key={l.crf}
                  onClick={() => setCrf(l.crf)}
                  className={`rounded-lg px-4 py-1.5 text-sm ${
                    crf === l.crf ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400">Resolution</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {SCALES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setMaxH(s.value)}
                  className={`rounded-lg px-4 py-1.5 text-sm ${
                    maxH === s.value ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      buildJob={(file) => {
        const out = 'out.mp4'
        const args = ['-i', inputName(file)]
        // Scale to height (even width via -2) only when downscaling is requested.
        if (maxH) args.push('-vf', `scale=-2:${maxH}`)
        args.push(
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          String(crf),
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          out,
        )
        return {
          args,
          output: out,
          outName: withExtension(file.name, 'compressed.mp4'),
          mime: 'video/mp4',
        }
      }}
    />
  )
}
