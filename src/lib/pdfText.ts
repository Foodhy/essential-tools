import * as pdfjs from 'pdfjs-dist'
import './pdfRender' // ensures the pdfjs worker port is configured

interface TextItem {
  str: string
  transform: number[]
  hasEOL?: boolean
}

/**
 * Extract text from a PDF, grouped into pages of lines. Items are clustered by
 * their y-position so words on the same baseline form one line; lines are then
 * ordered top-to-bottom. Good enough for reflowing PDF text into .txt / .docx.
 */
export async function extractPdfText(
  data: ArrayBuffer,
  onProgress?: (done: number, total: number) => void,
): Promise<string[][]> {
  const doc = await pdfjs.getDocument({ data }).promise
  const pages: string[][] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    const items = content.items as TextItem[]

    // Bucket items by rounded y so words on the same line group together.
    const lines = new Map<number, { x: number; str: string }[]>()
    for (const it of items) {
      if (!it.str) continue
      const y = Math.round(it.transform[5])
      const x = it.transform[4]
      if (!lines.has(y)) lines.set(y, [])
      lines.get(y)!.push({ x, str: it.str })
    }

    const ordered = [...lines.entries()]
      .sort((a, b) => b[0] - a[0]) // PDF y grows upward → top lines first
      .map(([, parts]) =>
        parts
          .sort((a, b) => a.x - b.x)
          .map((p) => p.str)
          .join('')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .filter((l) => l.length > 0)

    pages.push(ordered)
    page.cleanup()
    onProgress?.(i, doc.numPages)
  }
  await doc.destroy()
  return pages
}
