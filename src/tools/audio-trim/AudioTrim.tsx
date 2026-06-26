import { useState } from 'react'
import MediaTool, { inputName } from '../../components/MediaTool'
import VideoTrimmer from '../../components/VideoTrimmer'
import { withExtension } from '../../lib/files'

export default function AudioTrim() {
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)

  const valid = end > start

  return (
    <MediaTool
      title="Trim Audio"
      icon="🎙️"
      description="Cut a section of an audio file. No re-encode — fast and lossless."
      accept="audio/*"
      hint="One audio file"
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
        const ext = file.name.match(/\.([^.]+)$/)?.[1] ?? 'mp3'
        const out = `out.${ext}`
        return {
          args: ['-ss', String(start), '-i', inputName(file), '-t', String(end - start), '-c', 'copy', out],
          output: out,
          outName: withExtension(file.name, `clip.${ext}`),
          mime: file.type || 'audio/mpeg',
        }
      }}
    />
  )
}
