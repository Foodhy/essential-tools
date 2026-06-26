import { useRef, useState } from 'react'
import { formatBytes } from '../lib/files'
import FilePreview from './FilePreview'

interface DropZoneProps {
  accept?: string
  multiple?: boolean
  files: File[]
  onFiles: (files: File[]) => void
  hint?: string
  /** Show an inline preview (image/video/audio/PDF) for each file. Default true. */
  preview?: boolean
}

export default function DropZone({
  accept,
  multiple = false,
  files,
  onFiles,
  hint,
  preview = true,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  function handle(list: FileList | null) {
    if (!list || list.length === 0) return
    const arr = Array.from(list)
    onFiles(multiple ? [...files, ...arr] : arr.slice(0, 1))
  }

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          handle(e.dataTransfer.files)
        }}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          over
            ? 'border-violet-400 bg-violet-500/10'
            : 'border-white/15 bg-white/[0.02] hover:border-white/30'
        }`}
      >
        <div className="text-3xl">⬆️</div>
        <p className="mt-2 font-medium text-gray-200">
          Drop file{multiple ? 's' : ''} here or click to browse
        </p>
        {hint && <p className="mt-1 text-sm text-gray-500">{hint}</p>}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => handle(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="rounded-lg bg-white/5 p-3 text-sm"
            >
              <div className="flex items-center justify-between">
                <span className="truncate text-gray-200">{f.name}</span>
                <span className="flex items-center gap-3">
                  <span className="text-gray-500">{formatBytes(f.size)}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onFiles(files.filter((_, j) => j !== i))
                    }}
                    className="text-gray-500 hover:text-red-400"
                    aria-label="Remove"
                  >
                    ✕
                  </button>
                </span>
              </div>
              {preview && (
                <div className="mt-3">
                  <FilePreview file={f} compact={multiple} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
