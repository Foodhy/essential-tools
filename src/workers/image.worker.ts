import * as Comlink from 'comlink'
import imageCompression from 'browser-image-compression'

export type ImageFormat = 'png' | 'jpeg' | 'webp'

export interface ConvertOptions {
  format: ImageFormat
  quality: number // 0..1, ignored for png
}

export interface ResizeOptions {
  maxWidthOrHeight: number
  maxSizeMB: number
  format: ImageFormat
  quality: number
}

export interface ImageResult {
  blob: Blob
  width: number
  height: number
  size: number
}

const MIME: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

async function decode(file: File): Promise<ImageBitmap> {
  return createImageBitmap(file)
}

function encode(
  bitmap: ImageBitmap,
  format: ImageFormat,
  quality: number,
  width = bitmap.width,
  height = bitmap.height,
): Promise<Blob> {
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  if (format === 'jpeg') {
    // Flatten transparency onto white for formats without alpha.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }
  ctx.drawImage(bitmap, 0, 0, width, height)
  return canvas.convertToBlob({ type: MIME[format], quality })
}

const api = {
  async convert(file: File, opts: ConvertOptions): Promise<ImageResult> {
    const bitmap = await decode(file)
    const blob = await encode(bitmap, opts.format, opts.quality)
    const { width, height } = bitmap
    bitmap.close()
    return { blob, width, height, size: blob.size }
  },

  async upscale(file: File, factor: number, format: ImageFormat): Promise<ImageResult> {
    const bitmap = await decode(file)
    const w = Math.round(bitmap.width * factor)
    const h = Math.round(bitmap.height * factor)
    // Step-double for smoother enlargement, then high-quality final draw.
    let srcW = bitmap.width
    let srcH = bitmap.height
    let canvas = new OffscreenCanvas(srcW, srcH)
    let ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    while (srcW * 2 < w) {
      const next = new OffscreenCanvas(srcW * 2, srcH * 2)
      const nctx = next.getContext('2d')!
      nctx.imageSmoothingEnabled = true
      nctx.imageSmoothingQuality = 'high'
      nctx.drawImage(canvas, 0, 0, srcW * 2, srcH * 2)
      canvas = next
      ctx = nctx
      srcW *= 2
      srcH *= 2
    }
    const final = new OffscreenCanvas(w, h)
    const fctx = final.getContext('2d')!
    fctx.imageSmoothingEnabled = true
    fctx.imageSmoothingQuality = 'high'
    fctx.drawImage(canvas, 0, 0, w, h)
    const blob = await final.convertToBlob({ type: MIME[format], quality: 0.92 })
    return { blob, width: w, height: h, size: blob.size }
  },

  async rotate(
    file: File,
    opts: { degrees: number; flipH: boolean; flipV: boolean; format: ImageFormat; quality: number },
  ): Promise<ImageResult> {
    const bitmap = await decode(file)
    const rad = (opts.degrees * Math.PI) / 180
    const swap = opts.degrees === 90 || opts.degrees === 270
    const w = swap ? bitmap.height : bitmap.width
    const h = swap ? bitmap.width : bitmap.height
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d')!
    if (opts.format === 'jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, w, h)
    }
    ctx.translate(w / 2, h / 2)
    ctx.rotate(rad)
    ctx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1)
    ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2)
    bitmap.close()
    const blob = await canvas.convertToBlob({ type: MIME[opts.format], quality: opts.quality })
    return { blob, width: w, height: h, size: blob.size }
  },

  async resize(file: File, opts: ResizeOptions): Promise<ImageResult> {
    const compressed = await imageCompression(file, {
      maxWidthOrHeight: opts.maxWidthOrHeight,
      maxSizeMB: opts.maxSizeMB,
      useWebWorker: false, // already inside a worker
      fileType: MIME[opts.format],
      initialQuality: opts.quality,
    })
    const bitmap = await createImageBitmap(compressed)
    const { width, height } = bitmap
    bitmap.close()
    return { blob: compressed, width, height, size: compressed.size }
  },
}

export type ImageApi = typeof api

Comlink.expose(api)
