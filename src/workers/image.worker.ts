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
