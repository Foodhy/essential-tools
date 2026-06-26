import * as Comlink from 'comlink'
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'

export interface PdfApi {
  /** Merge an ordered list of PDF buffers into one. */
  merge(files: ArrayBuffer[]): Promise<Uint8Array>
  /** Page count of a single PDF. */
  pageCount(file: ArrayBuffer): Promise<number>
  /** Extract a set of 1-based page numbers into a new PDF (order preserved). */
  extractPages(file: ArrayBuffer, pages: number[]): Promise<Uint8Array>
  /** Build a PDF from images (one image per page, page sized to the image). */
  imagesToPdf(images: { bytes: ArrayBuffer; type: string }[]): Promise<Uint8Array>
  /** Rotate every page of a PDF by a multiple of 90 degrees. */
  rotatePages(file: ArrayBuffer, delta: number): Promise<Uint8Array>
  /** Stamp a diagonal text watermark on every page. */
  watermark(
    file: ArrayBuffer,
    opts: { text: string; opacity: number; size: number; color: [number, number, number] },
  ): Promise<Uint8Array>
  /** Add page numbers in a chosen corner. */
  addPageNumbers(
    file: ArrayBuffer,
    opts: { position: 'bottom-center' | 'bottom-right' | 'top-right'; start: number; size: number },
  ): Promise<Uint8Array>
  /** Build a new PDF from a 0-based page order (also covers delete + reorder). */
  reorderPages(file: ArrayBuffer, order: number[]): Promise<Uint8Array>
}

const api: PdfApi = {
  async merge(files) {
    const out = await PDFDocument.create()
    for (const buf of files) {
      const src = await PDFDocument.load(buf)
      const copied = await out.copyPages(src, src.getPageIndices())
      copied.forEach((p) => out.addPage(p))
    }
    return out.save()
  },

  async pageCount(file) {
    const doc = await PDFDocument.load(file)
    return doc.getPageCount()
  },

  async extractPages(file, pages) {
    const src = await PDFDocument.load(file)
    const total = src.getPageCount()
    const indices = pages
      .map((p) => p - 1)
      .filter((i) => i >= 0 && i < total)
    if (indices.length === 0) throw new Error('No valid pages selected')
    const out = await PDFDocument.create()
    const copied = await out.copyPages(src, indices)
    copied.forEach((p) => out.addPage(p))
    return out.save()
  },

  async imagesToPdf(images) {
    if (images.length === 0) throw new Error('No images provided')
    const out = await PDFDocument.create()
    for (const img of images) {
      const embedded = img.type.includes('png')
        ? await out.embedPng(img.bytes)
        : await out.embedJpg(img.bytes)
      const page = out.addPage([embedded.width, embedded.height])
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height })
    }
    return out.save()
  },

  async rotatePages(file, delta) {
    const doc = await PDFDocument.load(file)
    for (const page of doc.getPages()) {
      const current = page.getRotation().angle
      page.setRotation(degrees((current + delta) % 360))
    }
    return doc.save()
  },

  async watermark(file, opts) {
    const doc = await PDFDocument.load(file)
    const font = await doc.embedFont(StandardFonts.HelveticaBold)
    const [r, g, b] = opts.color
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize()
      const textWidth = font.widthOfTextAtSize(opts.text, opts.size)
      // Center the rotated text on the page.
      page.drawText(opts.text, {
        x: width / 2 - (textWidth / 2) * Math.cos(Math.PI / 4),
        y: height / 2 - (textWidth / 2) * Math.sin(Math.PI / 4),
        size: opts.size,
        font,
        color: rgb(r / 255, g / 255, b / 255),
        opacity: opts.opacity,
        rotate: degrees(45),
      })
    }
    return doc.save()
  },

  async addPageNumbers(file, opts) {
    const doc = await PDFDocument.load(file)
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const pages = doc.getPages()
    pages.forEach((page, i) => {
      const { width } = page.getSize()
      const label = String(opts.start + i)
      const tw = font.widthOfTextAtSize(label, opts.size)
      const margin = 24
      let x = width / 2 - tw / 2
      let y = margin
      if (opts.position === 'bottom-right') x = width - margin - tw
      if (opts.position === 'top-right') {
        x = width - margin - tw
        y = page.getSize().height - margin
      }
      page.drawText(label, { x, y, size: opts.size, font, color: rgb(0.3, 0.3, 0.3) })
    })
    return doc.save()
  },

  async reorderPages(file, order) {
    const src = await PDFDocument.load(file)
    const total = src.getPageCount()
    const indices = order.filter((i) => i >= 0 && i < total)
    if (indices.length === 0) throw new Error('No pages selected')
    const out = await PDFDocument.create()
    const copied = await out.copyPages(src, indices)
    copied.forEach((p) => out.addPage(p))
    return out.save()
  },
}

Comlink.expose(api)
