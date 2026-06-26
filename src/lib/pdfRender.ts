import * as pdfjs from 'pdfjs-dist'
import PdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker'

// Vite's ?worker import bundles the pdfjs worker reliably in dev + prod and
// keeps everything offline.
pdfjs.GlobalWorkerOptions.workerPort = new PdfjsWorker()

export interface RenderedPage {
  index: number // 1-based
  blob: Blob
}

/**
 * Render each page of a PDF to a PNG blob at the given scale.
 * Runs on the main thread (pdfjs parses in its own worker); progress fires per page.
 */
export async function renderPdfToImages(
  data: ArrayBuffer,
  scale: number,
  onProgress?: (done: number, total: number) => void,
): Promise<RenderedPage[]> {
  const loadingTask = pdfjs.getDocument({ data })
  const doc = await loadingTask.promise
  const total = doc.numPages
  const pages: RenderedPage[] = []

  for (let i = 1; i <= total; i++) {
    const page = await doc.getPage(i)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const ctx = canvas.getContext('2d')!
    await page.render({ canvasContext: ctx, viewport }).promise
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
    if (blob) pages.push({ index: i, blob })
    page.cleanup()
    onProgress?.(i, total)
  }

  await loadingTask.destroy()
  return pages
}
