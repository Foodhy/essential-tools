import * as Comlink from 'comlink'
import type { PdfApi } from '../workers/pdf.worker'
import type { ImageApi } from '../workers/image.worker'

/**
 * Lazily-created singleton Comlink proxies for each worker.
 * Workers spin up on first use so the home page stays light.
 */

let pdfProxy: Comlink.Remote<PdfApi> | null = null
export function getPdfWorker(): Comlink.Remote<PdfApi> {
  if (!pdfProxy) {
    const worker = new Worker(new URL('../workers/pdf.worker.ts', import.meta.url), {
      type: 'module',
    })
    pdfProxy = Comlink.wrap<PdfApi>(worker)
  }
  return pdfProxy
}

let imageProxy: Comlink.Remote<ImageApi> | null = null
export function getImageWorker(): Comlink.Remote<ImageApi> {
  if (!imageProxy) {
    const worker = new Worker(new URL('../workers/image.worker.ts', import.meta.url), {
      type: 'module',
    })
    imageProxy = Comlink.wrap<ImageApi>(worker)
  }
  return imageProxy
}
