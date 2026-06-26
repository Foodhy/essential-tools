import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'

/**
 * Single-threaded ffmpeg.wasm. Core files are served from /ffmpeg (bundled
 * locally + precached by the service worker) so everything works fully offline.
 * Single-thread core avoids SharedArrayBuffer, so no COOP/COEP headers needed.
 */

let instance: FFmpeg | null = null
let loadPromise: Promise<FFmpeg> | null = null

const BASE = '/ffmpeg'

export type ProgressFn = (ratio: number) => void

export async function getFFmpeg(): Promise<FFmpeg> {
  if (instance) return instance
  if (!loadPromise) {
    loadPromise = (async () => {
      const ff = new FFmpeg()
      await ff.load({
        coreURL: await toBlobURL(`${BASE}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${BASE}/ffmpeg-core.wasm`, 'application/wasm'),
      })
      instance = ff
      return ff
    })()
  }
  return loadPromise
}

/** Whether the wasm core is already loaded (drives a "loading engine…" hint). */
export function isFFmpegLoaded(): boolean {
  return instance !== null
}

export interface RunOptions {
  /** Input filename(s) -> File. */
  inputs: Record<string, File | Uint8Array>
  /** ffmpeg CLI args. */
  args: string[]
  /** Output filename ffmpeg will write, then we read back. */
  output: string
  onProgress?: ProgressFn
}

/** Write inputs, run one ffmpeg command, read the output, clean up. */
export async function runFFmpeg({
  inputs,
  args,
  output,
  onProgress,
}: RunOptions): Promise<Uint8Array> {
  const ff = await getFFmpeg()

  const handler = ({ progress }: { progress: number }) => {
    if (onProgress) onProgress(Math.min(Math.max(progress, 0), 1))
  }
  if (onProgress) ff.on('progress', handler)

  try {
    for (const [name, data] of Object.entries(inputs)) {
      await ff.writeFile(name, data instanceof Uint8Array ? data : await fetchFile(data))
    }
    await ff.exec(args)
    const out = await ff.readFile(output)
    // readFile returns Uint8Array for binary reads.
    return out as Uint8Array
  } finally {
    if (onProgress) ff.off('progress', handler)
    // Best-effort cleanup so repeated runs don't accumulate files.
    for (const name of Object.keys(inputs)) {
      try {
        await ff.deleteFile(name)
      } catch {
        /* ignore */
      }
    }
    try {
      await ff.deleteFile(output)
    } catch {
      /* ignore */
    }
  }
}
