import { useState } from 'react'
import MediaTool, { inputName } from '../../components/MediaTool'
import VideoTrimmer from '../../components/VideoTrimmer'
import { withExtension } from '../../lib/files'

export default function VideoTrim() {
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)

  const valid = end > start

  return (
    <MediaTool
      title="Trim Video"
      icon="✂️"
      description="Drag the handles to pick a clip. No re-encode — fast and lossless."
      accept="video/*"
      hint="One video file"
      runLabel="Trim & download"
      preview={false}
      options={(file) => (
        <VideoTrimmer
          file={file}
          start={start}
          end={end}
          onChange={(s, e) => {
            setStart(s)
            setEnd(e)
          }}
        />
      )}
      buildJob={(file) => {
        if (!valid) return null
        const ext = file.name.match(/\.([^.]+)$/)?.[1] ?? 'mp4'
        const out = `out.${ext}`
        return {
          // Input seek + duration, stream copy for speed.
          args: [
            '-ss',
            String(start),
            '-i',
            inputName(file),
            '-t',
            String(end - start),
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
