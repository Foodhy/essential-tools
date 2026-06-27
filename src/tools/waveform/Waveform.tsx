import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { downloadBlob, withExtension } from '../../lib/files'

const COLORS = ['#a78bfa', '#22d3ee', '#34d399', '#f59e0b', '#f43f5e']

export default function Waveform() {
  const [files, setFiles] = useState<File[]>([])
  const [color, setColor] = useState(COLORS[0])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [peaks, setPeaks] = useState<number[] | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const file = files[0]
  const W = 1000
  const H = 240

  // Decode audio → downsample to per-column peak amplitudes.
  useEffect(() => {
    setPeaks(null)
    setError('')
    if (!file) return
    let cancelled = false
    ;(async () => {
      setBusy(true)
      try {
        const buf = await file.arrayBuffer()
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const ac = new Ctx()
        const audio = await ac.decodeAudioData(buf)
        ac.close()
        const data = audio.getChannelData(0)
        const cols = W
        const block = Math.floor(data.length / cols) || 1
        const out: number[] = []
        for (let i = 0; i < cols; i++) {
          let max = 0
          const start = i * block
          for (let j = 0; j < block; j++) {
            const v = Math.abs(data[start + j] || 0)
            if (v > max) max = v
          }
          out.push(max)
        }
        if (!cancelled) setPeaks(out)
      } catch {
        if (!cancelled) setError('Could not decode this audio file')
      } finally {
        if (!cancelled) setBusy(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [file])

  // Paint peaks whenever they (or the color) change.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !peaks) return
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = color
    const mid = H / 2
    const bw = W / peaks.length
    for (let i = 0; i < peaks.length; i++) {
      const h = Math.max(1, peaks[i] * mid)
      ctx.fillRect(i * bw, mid - h, Math.max(1, bw - 0.5), h * 2)
    }
  }, [peaks, color])

  function download() {
    canvasRef.current?.toBlob((b) => {
      if (b && file) downloadBlob(b, withExtension(file.name, 'waveform.png'))
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="Audio Waveform"
      icon="〰️"
      description="Render an audio file's waveform as a PNG image."
    >
      <DropZone accept="audio/*" files={files} onFiles={setFiles} hint="One audio file" preview={false} />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Decoding audio…" />
        </div>
      )}

      {peaks && (
        <div className="mt-5">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">Color</span>
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                style={{ background: c }}
                className={`h-6 w-6 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
          <div className="mt-4 overflow-hidden rounded-lg bg-black/40 p-3">
            <canvas ref={canvasRef} className="w-full" />
          </div>
          <button
            onClick={download}
            className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500"
          >
            Download PNG
          </button>
        </div>
      )}
    </ToolLayout>
  )
}
