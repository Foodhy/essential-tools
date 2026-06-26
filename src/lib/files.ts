/** File IO helpers: read inputs, trigger downloads, save-picker where available. */

export function readAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return file.arrayBuffer()
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

/** Swap or append an extension on a filename. */
export function withExtension(name: string, ext: string): string {
  const base = name.replace(/\.[^./\\]+$/, '')
  return `${base}.${ext.replace(/^\./, '')}`
}

interface SaveFilePickerWindow {
  showSaveFilePicker?: (opts: {
    suggestedName?: string
    types?: { description: string; accept: Record<string, string[]> }[]
  }) => Promise<{
    createWritable: () => Promise<{
      write: (data: Blob) => Promise<void>
      close: () => Promise<void>
    }>
  }>
}

/**
 * Save a blob to disk. Uses the File System Access API save-picker when
 * available (Chromium), otherwise falls back to an anchor download.
 */
export async function saveBlob(blob: Blob, suggestedName: string): Promise<void> {
  const w = window as unknown as SaveFilePickerWindow
  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({ suggestedName })
      const writable = await handle.createWritable()
      await writable.write(blob)
      await writable.close()
      return
    } catch (err) {
      // User cancelled the picker — abort silently; anything else falls back.
      if (err instanceof DOMException && err.name === 'AbortError') return
    }
  }
  downloadBlob(blob, suggestedName)
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
