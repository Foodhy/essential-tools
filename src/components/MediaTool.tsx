import { useState, type ReactNode } from 'react'
import ToolLayout from './ToolLayout'
import DropZone from './DropZone'
import ProgressBar from './ProgressBar'
import { isFFmpegLoaded, runFFmpeg } from '../lib/ffmpeg'
import { formatBytes, saveBlob } from '../lib/files'

export interface MediaJob {
  args: string[]
  /** ffmpeg output filename (in its virtual FS). */
  output: string
  /** Suggested download filename. */
  outName: string
  mime: string
}

interface MediaToolProps {
  title: string
  icon: string
  description: string
  accept: string
  hint: string
  runLabel: string
  /** Render options once a file is chosen. */
  options?: (file: File) => ReactNode
  /** Build the ffmpeg job; return null if options are incomplete. */
  buildJob: (file: File) => MediaJob | null
  /** Show DropZone's generic file preview. Off when options render their own. */
  preview?: boolean
}

export default function MediaTool({
  title,
  icon,
  description,
  accept,
  hint,
  runLabel,
  options,
  buildJob,
  preview = true,
}: MediaToolProps) {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ size: number } | null>(null)

  const file = files[0]

  async function run() {
    if (!file) return
    const job = buildJob(file)
    if (!job) {
      setError('Please complete the options above')
      return
    }
    setError('')
    setResult(null)
    setBusy(true)
    setProgress(undefined)
    setStatus(isFFmpegLoaded() ? 'Processing…' : 'Loading engine (first run only)…')
    try {
      const data = await runFFmpeg({
        inputs: { [inputName(file)]: file },
        args: job.args,
        output: job.output,
        onProgress: (r) => {
          setStatus('Processing…')
          setProgress(r)
        },
      })
      const blob = new Blob([data as BlobPart], { type: job.mime })
      setResult({ size: blob.size })
      await saveBlob(blob, job.outName)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed')
    } finally {
      setBusy(false)
      setProgress(undefined)
      setStatus('')
    }
  }

  return (
    <ToolLayout title={title} icon={icon} description={description}>
      <DropZone accept={accept} files={files} onFiles={setFiles} hint={hint} preview={preview} />

      {file && options && <div className="mt-5 space-y-5">{options(file)}</div>}

      {result && (
        <p className="mt-4 text-sm text-green-400">Done — {formatBytes(result.size)}. Saved.</p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label={status} />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {runLabel}
      </button>
    </ToolLayout>
  )
}

/** Stable input filename with the original extension preserved for ffmpeg. */
export function inputName(file: File): string {
  const ext = file.name.match(/\.([^.]+)$/)?.[1] ?? 'bin'
  return `input.${ext}`
}
