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
  {
    id: 'hash',
    name: 'Hash & Verify',
    description: 'SHA hash of text/file, with integrity check.',
    category: 'Data',
    icon: '🔑',
    path: '/data/hash',
    ready: true,
  },
  {
    id: 'base64',
    name: 'Base64 Encode / Decode',
    description: 'Convert text to and from Base64.',
    category: 'Data',
    icon: '🔤',
    path: '/data/base64',
    ready: true,
  },
  {
    id: 'json-format',
    name: 'JSON Formatter',
    description: 'Validate, pretty-print or minify JSON.',
    category: 'Data',
    icon: '📋',
    path: '/data/json',
    ready: true,
  },
  {
    id: 'text-case',
    name: 'Text Case Converter',
    description: 'Upper, lower, title, camel, snake, kebab.',
    category: 'Data',
    icon: '🔡',
    path: '/data/text-case',
    ready: true,
  },
  {
    id: 'uuid',
    name: 'UUID Generator',
    description: 'Generate random v4 UUIDs.',
    category: 'Data',
    icon: '🆔',
    path: '/data/uuid',
    ready: true,
  },
  {
    id: 'pdf-to-images',
    name: 'PDF → Images',
    description: 'Render each PDF page to a PNG (ZIP for multiple pages).',
    category: 'PDF',
    icon: '🖨️',
    path: '/pdf/to-images',
    ready: true,
  },
  {
    id: 'images-to-pdf',
    name: 'Images → PDF',
    description: 'Combine images into one PDF, a page each.',
    category: 'PDF',
    icon: '📚',
    path: '/pdf/from-images',
    ready: true,
  },
  // --- Audio/Video (ffmpeg.wasm) ---
  {
    id: 'extract-audio',
    name: 'Extract Audio',
    description: 'Pull the audio track out of a video (mp3/wav/m4a/ogg).',
    category: 'Audio/Video',
    icon: '🎵',
    path: '/av/extract-audio',
    ready: true,
  },
  {
    id: 'av-convert',
    name: 'Convert Video',
    description: 'Re-encode video to MP4 or WebM.',
    category: 'Audio/Video',
    icon: '🎬',
    path: '/av/convert',
    ready: true,
  },
  {
    id: 'video-trim',
    name: 'Trim Video',
    description: 'Cut a clip between two timestamps, lossless.',
    category: 'Audio/Video',
    icon: '✂️',
    path: '/av/trim',
    ready: true,
  },
  {
    id: 'video-to-gif',
    name: 'Video → GIF',
    description: 'Turn a short clip into an animated GIF.',
    category: 'Audio/Video',
    icon: '🎞️',
    path: '/av/to-gif',
    ready: true,
  },
  {
    id: 'ocr',
    name: 'Image to Text (OCR)',
    description: 'Extract text from images/scans. Offline, English.',
    category: 'Image',
    icon: '🔎',
    path: '/image/ocr',
    ready: true,
  },
  {
    id: 'bg-remove',
    name: 'Remove Background',
    description: 'AI-erase the background to a transparent PNG.',
    category: 'Image',
    icon: '🪄',
    path: '/image/bg-remove',
    ready: true,
  },
  {
    id: 'image-upscale',
    name: 'Enlarge Image',
    description: 'Increase image size with quality resampling.',
    category: 'Image',
    icon: '🔍',
    path: '/image/upscale',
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
]

export const CATEGORIES: ToolCategory[] = ['PDF', 'Image', 'Audio/Video', 'Data']

export function getTool(id: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.id === id)
}
