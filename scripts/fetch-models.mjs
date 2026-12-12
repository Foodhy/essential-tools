// Populates public/ with all large offline assets (ffmpeg core, tesseract
// engine + language data, and the imgly background-removal model + ONNX
// runtime). These are intentionally git-ignored — run `npm run fetch-models`
// once after cloning. No external CDN is contacted at app runtime; everything
// is served from the app's own origin and cached on first use.

import { cp, mkdir, access, readFile, writeFile, rm } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'

const root = new URL('..', import.meta.url).pathname
const pub = `${root}public`

async function exists(p) {
  try {
    await access(p)
    return true
  } catch {
    return false
  }
}

async function download(url, dest) {
  if (await exists(dest)) {
    console.log('  skip (exists):', dest.replace(pub, 'public'))
    return
  }
  await mkdir(dest.split('/').slice(0, -1).join('/'), { recursive: true })
  console.log('  GET', url)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`)
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest))
}

// 1. ffmpeg.wasm core
// Cloudflare Pages caps a single site asset at 25 MiB. ffmpeg-core.wasm is
// ~31 MiB, so we split it into <25 MiB parts that the runtime reassembles into
// one Blob URL (see src/lib/ffmpeg.ts). The JS loader is small and copied as-is.
console.log('ffmpeg core…')
const ffSrc = `${root}node_modules/@ffmpeg/core/dist/esm`
await mkdir(`${pub}/ffmpeg`, { recursive: true })
await cp(`${ffSrc}/ffmpeg-core.js`, `${pub}/ffmpeg/ffmpeg-core.js`)
const PART = 16 * 1024 * 1024
const wasm = await readFile(`${ffSrc}/ffmpeg-core.wasm`)
const parts = []
for (let i = 0, off = 0; off < wasm.length; i++, off += PART) {
  const name = `ffmpeg-core.wasm.part${i}`
  await writeFile(`${pub}/ffmpeg/${name}`, wasm.subarray(off, off + PART))
  parts.push(name)
}
await writeFile(`${pub}/ffmpeg/ffmpeg-core.wasm.json`, JSON.stringify({ parts }))
// Drop the single-file core from earlier runs (it exceeds the Pages limit).
await rm(`${pub}/ffmpeg/ffmpeg-core.wasm`, { force: true })

// 2. tesseract engine
console.log('tesseract engine…')
await mkdir(`${pub}/tesseract/lang`, { recursive: true })
await cp(
  `${root}node_modules/tesseract.js/dist/worker.min.js`,
  `${pub}/tesseract/worker.min.js`,
)
const coreSrc = `${root}node_modules/tesseract.js-core`
for (const v of ['relaxedsimd-lstm', 'simd-lstm', 'lstm']) {
  for (const ext of ['js', 'wasm', 'wasm.js']) {
    await cp(
      `${coreSrc}/tesseract-core-${v}.${ext}`,
      `${pub}/tesseract/tesseract-core-${v}.${ext}`,
    )
  }
}
await download(
  'https://tessdata.projectnaptha.com/4.0.0/eng.traineddata.gz',
  `${pub}/tesseract/lang/eng.traineddata.gz`,
)

// 3. imgly background-removal model + onnxruntime (quint8 = smallest)
console.log('imgly background-removal model…')
const IMGLY_VER = '1.7.0'
const base = `https://staticimgly.com/@imgly/background-removal-data/${IMGLY_VER}/dist`
await mkdir(`${pub}/imgly`, { recursive: true })
await download(`${base}/resources.json`, `${pub}/imgly/resources.json`)
// imgly stores assets as content-addressed 4MB chunks (named by hash). We
// vendor the chunks for the runtime + the smallest model (quint8) only.
const resources = JSON.parse(await readFile(`${pub}/imgly/resources.json`, 'utf8'))
const wanted = [
  '/onnxruntime-web/ort-wasm-simd-threaded.jsep.wasm',
  '/onnxruntime-web/ort-wasm-simd-threaded.wasm',
  '/onnxruntime-web/ort-wasm-simd-threaded.jsep.mjs',
  '/onnxruntime-web/ort-wasm-simd-threaded.mjs',
  '/models/isnet_quint8',
]
const chunkNames = new Set()
for (const key of wanted) {
  const entry = resources[key]
  if (!entry?.chunks) throw new Error(`No chunks for ${key} in resources.json`)
  for (const c of entry.chunks) chunkNames.add(c.name)
}
console.log(`  ${chunkNames.size} chunks to fetch`)
for (const name of chunkNames) {
  await download(`${base}/${name}`, `${pub}/imgly/${name}`)
}

console.log('\nDone. public/ is ready for offline use.')
