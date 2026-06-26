import * as Comlink from 'comlink'
import { PDFDocument } from 'pdf-lib'

export interface PdfApi {
  /** Merge an ordered list of PDF buffers into one. */
  merge(files: ArrayBuffer[]): Promise<Uint8Array>
  /** Page count of a single PDF. */
  pageCount(file: ArrayBuffer): Promise<number>
  /** Extract a set of 1-based page numbers into a new PDF (order preserved). */
  extractPages(file: ArrayBuffer, pages: number[]): Promise<Uint8Array>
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
}

Comlink.expose(api)
