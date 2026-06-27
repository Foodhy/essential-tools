import { useState } from 'react'
import { zipSync, type Zippable } from 'fflate'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { downloadBlob } from '../../lib/files'

const SIZES = [16, 32, 48, 64, 128, 180, 192, 256, 512]
const ICO_SIZES = [16, 32, 48]

/** Resize an image bitmap to a square PNG of `size` px. */
async function pngAt(bitmap: ImageBitmap, size: number): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, 0, 0, size, size)
  const blob = await canvas.convertToBlob({ type: 'image/png' })
  return new Uint8Array(await blob.arrayBuffer())
}

/** Pack PNG entries into a multi-size .ico (ICO supports embedded PNGs). */
function buildIco(entries: { size: number; png: Uint8Array }[]): Uint8Array {
  const count = entries.length
  const header = 6 + count * 16
  let total = header
  for (const e of entries) total += e.png.length
  const out = new Uint8Array(total)
  const dv = new DataView(out.buffer)
  dv.setUint16(0, 0, true) // reserved
  dv.setUint16(2, 1, true) // type: icon
  dv.setUint16(4, count, true)
  let offset = header
  entries.forEach((e, i) => {
    const dir = 6 + i * 16
    out[dir] = e.size >= 256 ? 0 : e.size // width (0 = 256)
    out[dir + 1] = e.size >= 256 ? 0 : e.size // height
    out[dir + 2] = 0 // palette
    out[dir + 3] = 0 // reserved
    dv.setUint16(dir + 4, 1, true) // color planes
    dv.setUint16(dir + 6, 32, true) // bits per pixel
    dv.setUint32(dir + 8, e.png.length, true) // size of data
    dv.setUint32(dir + 12, offset, true) // offset
    out.set(e.png, offset)
    offset += e.png.length
  })
  return out
}

export default function Favicon() {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const file = files[0]

  async function run() {
    if (!file) return
    setError('')
    setDone(false)
    setBusy(true)
    try {
      const bitmap = await createImageBitmap(file)
      const entries: Zippable = {}
      const icoParts: { size: number; png: Uint8Array }[] = []
      for (const size of SIZES) {
        const png = await pngAt(bitmap, size)
        entries[`favicon-${size}x${size}.png`] = png
        if (ICO_SIZES.includes(size)) icoParts.push({ size, png })
      }
      bitmap.close()
      entries['favicon.ico'] = buildIco(icoParts)
      // A ready-to-paste HTML snippet.
      entries['snippet.html'] = new TextEncoder().encode(
        [
          '<link rel="icon" href="/favicon.ico" sizes="any">',
          '<link rel="icon" type="image/png" href="/favicon-32x32.png">',
          '<link rel="apple-touch-icon" href="/favicon-180x180.png">',
        ].join('\n'),
      )
      const zipped = zipSync(entries, { level: 6 })
      downloadBlob(new Blob([zipped as BlobPart], { type: 'application/zip' }), 'favicons.zip')
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate favicons')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Favicon Generator"
      icon="⭐"
      description="Turn one image into a full favicon set (PNG sizes + .ico) in a ZIP."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="A square image works best" />

      {file && (
        <p className="mt-4 text-xs text-gray-500">
          Generates {SIZES.length} PNG sizes (16–512px), a multi-size{' '}
          <code className="text-violet-300">favicon.ico</code>, and an HTML snippet.
        </p>
      )}

      {done && <p className="mt-4 text-sm text-green-400">Done — favicons.zip saved.</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Generating…" />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Generate favicon set
      </button>
    </ToolLayout>
  )
}
