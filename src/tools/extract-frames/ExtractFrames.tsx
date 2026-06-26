import { useState } from 'react'
import { zipSync, type Zippable } from 'fflate'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { getFFmpeg, isFFmpegLoaded } from '../../lib/ffmpeg'
import { inputName } from '../../components/MediaTool'
import { downloadBlob } from '../../lib/files'

const RATES = [
  { label: '1 / sec', value: 1 },
  { label: '2 / sec', value: 2 },
  { label: 'Every frame', value: 0 },
]

export default function ExtractFrames() {
  const [files, setFiles] = useState<File[]>([])
  const [fps, setFps] = useState(1)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [count, setCount] = useState<number | null>(null)

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setCount(null)
    setBusy(true)
    setStatus(isFFmpegLoaded() ? 'Extracting frames…' : 'Loading engine (first run only)…')
    const inName = inputName(file)
    const pattern = 'frame_%04d.png'
    try {
      const ff = await getFFmpeg()
      const { fetchFile } = await import('@ffmpeg/util')
      await ff.writeFile(inName, await fetchFile(file))
      const vf = fps > 0 ? ['-vf', `fps=${fps}`] : []
      setStatus('Extracting frames…')
      await ff.exec(['-i', inName, ...vf, pattern])

      // Collect every frame_*.png the run produced.
      const dir = await ff.listDir('/')
      const names = dir
        .filter((e) => !e.isDir && /^frame_\d+\.png$/.test(e.name))
        .map((e) => e.name)
        .sort()
      if (names.length === 0) throw new Error('No frames were produced')

      const entries: Zippable = {}
      for (const name of names) {
        const data = (await ff.readFile(name)) as Uint8Array
        entries[name] = data
        await ff.deleteFile(name)
      }
      await ff.deleteFile(inName)

      const zipped = zipSync(entries, { level: 0 })
      const base = file.name.replace(/\.[^.]+$/, '')
      downloadBlob(new Blob([zipped as BlobPart], { type: 'application/zip' }), `${base}-frames.zip`)
      setCount(names.length)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Frame extraction failed')
    } finally {
      setBusy(false)
      setStatus('')
    }
  }

  return (
    <ToolLayout
      title="Extract Frames"
      icon="🎞️"
      description="Pull still frames out of a video as PNGs, downloaded as a ZIP."
    >
      <DropZone accept="video/*" files={files} onFiles={setFiles} hint="One video file" />

      {file && (
        <div className="mt-5">
          <label className="text-sm text-gray-400">How many frames</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {RATES.map((r) => (
              <button
                key={r.value}
                onClick={() => setFps(r.value)}
                className={`rounded-lg px-4 py-1.5 text-sm ${
                  fps === r.value ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {fps === 0 && (
            <p className="mt-2 text-xs text-amber-400">
              Every frame can produce a lot of images on long clips.
            </p>
          )}
        </div>
      )}

      {count !== null && (
        <p className="mt-4 text-sm text-green-400">Done — {count} frames. Saved as ZIP.</p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label={status} />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Extract &amp; download ZIP
      </button>
    </ToolLayout>
  )
}
