import * as Comlink from 'comlink'
import { PDFDocument, degrees } from 'pdf-lib'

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
}

Comlink.expose(api)
