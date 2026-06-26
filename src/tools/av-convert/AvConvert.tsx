import { useState } from 'react'
import MediaTool, { inputName } from '../../components/MediaTool'
import { withExtension } from '../../lib/files'

// Video container -> codecs. WebM (VP8/Vorbis) keeps wasm encode times reasonable.
const PROFILE: Record<'mp4' | 'webm', { args: string[]; mime: string }> = {
  mp4: { args: ['-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-b:a', '160k'], mime: 'video/mp4' },
  webm: { args: ['-c:v', 'libvpx', '-b:v', '1M', '-c:a', 'libvorbis'], mime: 'video/webm' },
}

export default function AvConvert() {
  const [fmt, setFmt] = useState<'mp4' | 'webm'>('mp4')

  return (
    <MediaTool
      title="Convert Video"
      icon="🎬"
      description="Change video container/codec. Re-encoding in the browser — large files take a while."
      accept="video/*"
      hint="One video file"
      runLabel="Convert & download"
      options={() => (
        <div>
          <label className="text-sm text-gray-400">Output format</label>
          <div className="mt-2 flex gap-2">
            {(['mp4', 'webm'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFmt(f)}
                className={`rounded-lg px-4 py-1.5 text-sm uppercase ${
                  fmt === f
                    ? 'bg-violet-600 text-white'
                    : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Tip: shorter clips encode much faster. MP4 uses the ultrafast preset.
          </p>
        </div>
      )}
      buildJob={(file) => {
        const out = `out.${fmt}`
        return {
          args: ['-i', inputName(file), ...PROFILE[fmt].args, out],
          output: out,
          outName: withExtension(file.name, fmt),
          mime: PROFILE[fmt].mime,
        }
      }}
    />
  )
}
