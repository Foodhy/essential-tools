import { useState } from 'react'
import MediaTool, { inputName } from '../../components/MediaTool'
import { withExtension } from '../../lib/files'

export default function VideoToGif() {
  const [fps, setFps] = useState(12)
  const [width, setWidth] = useState(480)

  return (
    <MediaTool
      title="Video → GIF"
      icon="🎞️"
      description="Turn a short video clip into an animated GIF."
      accept="video/*"
      hint="One video file (keep it short for a small GIF)"
      runLabel="Make GIF & download"
      options={() => (
        <div className="space-y-5">
          <div>
            <label className="text-sm text-gray-400">Frame rate: {fps} fps</label>
            <input
              type="range"
              min={5}
              max={24}
              step={1}
              value={fps}
              onChange={(e) => setFps(parseInt(e.target.value, 10))}
              className="mt-2 w-full accent-violet-500"
            />
          </div>
          <div>
            <label className="text-sm text-gray-400">Width: {width}px</label>
            <input
              type="range"
              min={160}
              max={800}
              step={20}
              value={width}
              onChange={(e) => setWidth(parseInt(e.target.value, 10))}
              className="mt-2 w-full accent-violet-500"
            />
          </div>
          <p className="text-xs text-gray-500">Height scales automatically to keep aspect ratio.</p>
        </div>
      )}
      buildJob={(file) => {
        const out = 'out.gif'
        const vf = `fps=${fps},scale=${width}:-1:flags=lanczos`
        return {
          args: ['-i', inputName(file), '-vf', vf, '-loop', '0', out],
          output: out,
          outName: withExtension(file.name, 'gif'),
          mime: 'image/gif',
        }
      }}
    />
  )
}
