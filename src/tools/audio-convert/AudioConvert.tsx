import { useState } from 'react'
import MediaTool, { inputName } from '../../components/MediaTool'
import { withExtension } from '../../lib/files'

type Fmt = 'mp3' | 'wav' | 'm4a' | 'ogg' | 'flac'

const CODEC: Record<Fmt, { args: string[]; mime: string }> = {
  mp3: { args: ['-c:a', 'libmp3lame', '-q:a', '2'], mime: 'audio/mpeg' },
  wav: { args: ['-c:a', 'pcm_s16le'], mime: 'audio/wav' },
  m4a: { args: ['-c:a', 'aac', '-b:a', '192k'], mime: 'audio/mp4' },
  ogg: { args: ['-c:a', 'libvorbis', '-q:a', '5'], mime: 'audio/ogg' },
  flac: { args: ['-c:a', 'flac'], mime: 'audio/flac' },
}

const FORMATS: Fmt[] = ['mp3', 'wav', 'm4a', 'ogg', 'flac']

export default function AudioConvert() {
  const [fmt, setFmt] = useState<Fmt>('mp3')

  return (
    <MediaTool
      title="Convert Audio"
      icon="🎚️"
      description="Re-encode audio between MP3, WAV, M4A, OGG and FLAC."
      accept="audio/*"
      hint="One audio file"
      runLabel="Convert & download"
      options={() => (
        <div>
          <label className="text-sm text-gray-400">Output format</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <button
                key={f}
                onClick={() => setFmt(f)}
                className={`rounded-lg px-4 py-1.5 text-sm uppercase ${
                  fmt === f ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
      buildJob={(file) => {
        const out = `out.${fmt}`
        return {
          args: ['-i', inputName(file), '-vn', ...CODEC[fmt].args, out],
          output: out,
          outName: withExtension(file.name, fmt),
          mime: CODEC[fmt].mime,
        }
      }}
    />
  )
}
