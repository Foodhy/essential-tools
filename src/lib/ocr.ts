import { createWorker, type Worker } from 'tesseract.js'

/**
 * Tesseract OCR with all assets self-hosted under /tesseract (worker, wasm
 * core, and the English language model) so it runs fully offline.
 */

const OPTS = {
  workerPath: '/tesseract/worker.min.js',
  corePath: '/tesseract',
  langPath: '/tesseract/lang',
}

let workerPromise: Promise<Worker> | null = null
let currentProgress: ((ratio: number) => void) | null = null

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      ...OPTS,
      logger: (m) => {
        if (m.status === 'recognizing text') currentProgress?.(m.progress)
      },
    })
  }
  return workerPromise
}

export async function recognize(
  file: File | Blob,
  onProgress?: (ratio: number) => void,
): Promise<string> {
  currentProgress = onProgress ?? null
  try {
    const worker = await getWorker()
    const { data } = await worker.recognize(file)
    return data.text
  } finally {
    currentProgress = null
  }
}
