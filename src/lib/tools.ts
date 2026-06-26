export type ToolCategory = 'PDF' | 'Image' | 'Data' | 'Audio/Video'

export interface ToolMeta {
  id: string
  name: string
  description: string
  category: ToolCategory
  icon: string
  path: string
  /** false = listed on home as a future tool (disabled card) */
  ready: boolean
}

export const TOOLS: ToolMeta[] = [
  {
    id: 'pdf-merge',
    name: 'Merge PDF',
    description: 'Combine multiple PDFs into one file, in order.',
    category: 'PDF',
    icon: '📑',
    path: '/pdf/merge',
    ready: true,
  },
  {
    id: 'pdf-split',
    name: 'Split / Extract PDF',
    description: 'Pull out specific pages or a page range into a new PDF.',
    category: 'PDF',
    icon: '✂️',
    path: '/pdf/split',
    ready: true,
  },
  {
    id: 'image-convert',
    name: 'Convert Image',
    description: 'Change image format: PNG ↔ JPG ↔ WebP.',
    category: 'Image',
    icon: '🖼️',
    path: '/image/convert',
    ready: true,
  },
  {
    id: 'image-resize',
    name: 'Resize / Compress Image',
    description: 'Shrink dimensions or file size while keeping quality.',
    category: 'Image',
    icon: '📐',
    path: '/image/resize',
    ready: true,
  },
  {
    id: 'qr-generate',
    name: 'QR Code Generator',
    description: 'Turn any text or URL into a downloadable QR code.',
    category: 'Data',
    icon: '🔳',
    path: '/data/qr',
    ready: true,
  },
  // --- Roadmap placeholders (disabled) ---
  {
    id: 'pdf-compress',
    name: 'Compress PDF',
    description: 'Reduce PDF file size. (Coming soon)',
    category: 'PDF',
    icon: '🗜️',
    path: '/pdf/compress',
    ready: false,
  },
  {
    id: 'extract-audio',
    name: 'Extract Audio',
    description: 'Pull the audio track out of a video. (Coming soon)',
    category: 'Audio/Video',
    icon: '🎵',
    path: '/av/extract-audio',
    ready: false,
  },
  {
    id: 'bg-remove',
    name: 'Remove Background',
    description: 'Erase image background automatically. (Coming soon)',
    category: 'Image',
    icon: '🪄',
    path: '/image/bg-remove',
    ready: false,
  },
]

export const CATEGORIES: ToolCategory[] = ['PDF', 'Image', 'Audio/Video', 'Data']

export function getTool(id: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.id === id)
}
