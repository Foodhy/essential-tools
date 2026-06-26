import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { removeBackground } from '../../lib/bgRemove'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

export default function BgRemove() {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | undefined>(undefined)
  const [error, setError] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)

  const file = files[0]

  useEffect(() => () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl)
  }, [resultUrl])

  async function run() {
    if (!file) return
    setError('')
    setResultBlob(null)
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    setResultUrl('')
    setBusy(true)
    setProgress(undefined)
    try {
      const blob = await removeBackground(file, (r) => setProgress(r))
      setResultBlob(blob)
      setResultUrl(URL.createObjectURL(blob))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Background removal failed')
    } finally {
      setBusy(false)
      setProgress(undefined)
    }
  }

  return (
    <ToolLayout
      title="Remove Background"
      icon="🪄"
      description="Erase the background from a photo, leaving a transparent PNG. Runs an AI model locally."
    >
      <DropZone accept="image/*" files={files} onFiles={setFiles} hint="A photo with a clear subject" />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar
            value={progress}
            label={progress === undefined ? 'Loading model (first run only)…' : 'Removing background…'}
          />
        </div>
      )}

      <button
        onClick={run}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Remove background
      </button>

      {resultUrl && resultBlob && (
        <div className="mt-5">
          <label className="text-sm text-gray-400">Result ({formatBytes(resultBlob.size)})</label>
          <div
            className="mt-2 flex justify-center rounded-lg p-4"
            style={{
              backgroundImage:
                'repeating-conic-gradient(#444 0% 25%, #222 0% 50%)',
              backgroundSize: '20px 20px',
            }}
          >
            <img src={resultUrl} alt="result" className="max-h-80 object-contain" />
          </div>
          <button
            onClick={() => saveBlob(resultBlob, withExtension(file!.name, 'nobg.png'))}
            className="mt-3 w-full rounded-lg bg-white/10 py-2 font-medium text-gray-100 hover:bg-white/20"
          >
            Download PNG
          </button>
        </div>
      )}
    </ToolLayout>
  )
}
