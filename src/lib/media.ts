/** Media-type detection and formatting helpers shared by preview components. */

export type FileKind = 'image' | 'video' | 'audio' | 'pdf' | 'other'

/** Detect the broad media kind of a file from its MIME type / extension. */
export function fileKind(file: File): FileKind {
  const t = file.type
  if (t.startsWith('image/')) return 'image'
  if (t.startsWith('video/')) return 'video'
  if (t.startsWith('audio/')) return 'audio'
  if (t === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'pdf'
  // Fall back to extension for files the OS didn't type.
  if (/\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name)) return 'image'
  if (/\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(file.name)) return 'video'
  if (/\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(file.name)) return 'audio'
  return 'other'
}

/** Format seconds as m:ss (or h:mm:ss). */
export function formatDuration(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '—'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  const ss = String(s).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
