import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import { downloadBlob, withExtension } from '../../lib/files'

// Dark → light luminance ramp.
const RAMP = '@%#*+=-:. '

export default function AsciiArt() {
  const [files, setFiles] = useState<File[]>([])
  const [width, setWidth] = useState(100)
  const [invert, setInvert] = useState(false)
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null)
  const [art, setArt] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const file = files[0]

  useEffect(() => {
    setArt('')
    setError('')
    setBitmap(null)
    if (!file) return
    let cancelled = false
    createImageBitmap(file)
      .then((bm) => {
        if (!cancelled) setBitmap(bm)
        else bm.close()
      })
      .catch(() => {
        if (!cancelled) setError('Could not read this image')
      })
    return () => {
      cancelled = true
    }
  }, [file])

  useEffect(() => {
    if (!bitmap) return
    setCopied(false)
    // Characters are ~2x taller than wide → halve vertical sampling.
    const cols = width
    const rows = Math.max(1, Math.round((bitmap.height / bitmap.width) * cols * 0.5))
    const canvas = document.createElement('canvas')
    canvas.width = cols
    canvas.height = rows
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0, cols, rows)
    const data = ctx.getImageData(0, 0, cols, rows).data
    const ramp = invert ? [...RAMP].reverse().join('') : RAMP
    let out = ''
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4
        const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
        const idx = Math.min(ramp.length - 1, Math.floor(lum * (ramp.length - 1)))
        out += ramp[idx]
      }
      out += '\n'
    }
    setArt(out)
  }, [bitmap, width, invert])

  return (
    <ToolLayout
      title="Image → ASCII Art"
      icon="🔡"
      description="Turn an image into text-character art."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="One image file" preview={false} />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {file && (
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[12rem]">
            <label className="text-sm text-gray-400">Width: {width} chars</label>
            <input
              type="range"
              min={40}
              max={200}
              step={10}
              value={width}
              onChange={(e) => setWidth(parseInt(e.target.value, 10))}
              className="mt-2 w-full accent-violet-500"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-200">
            <input
              type="checkbox"
              checked={invert}
              onChange={(e) => setInvert(e.target.checked)}
              className="accent-violet-500"
            />
            Invert (dark bg)
          </label>
        </div>
      )}

      {art && (
        <div className="mt-4">
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(art)
                setCopied(true)
              }}
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
            <button
              onClick={() =>
                downloadBlob(new Blob([art], { type: 'text/plain' }), withExtension(file.name, 'txt'))
              }
              className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
            >
              Download .txt
            </button>
          </div>
          <pre className="mt-2 overflow-auto rounded-lg bg-black p-3 font-mono leading-[0.6rem] text-[0.5rem] text-green-300">
            {art}
          </pre>
        </div>
      )}
    </ToolLayout>
  )
}
