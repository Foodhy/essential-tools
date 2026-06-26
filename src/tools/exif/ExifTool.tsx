import { useEffect, useState } from 'react'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import { readExif, type ExifEntry } from '../../lib/exif'
import { getImageWorker } from '../../lib/worker'
import { formatBytes, saveBlob, withExtension } from '../../lib/files'

export default function ExifTool() {
  const [files, setFiles] = useState<File[]>([])
  const [entries, setEntries] = useState<ExifEntry[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [cleaned, setCleaned] = useState<{ size: number } | null>(null)

  const file = files[0]
  const hasGps = entries?.some((e) => e.label === 'GPS Location')

  useEffect(() => {
    setEntries(null)
    setCleaned(null)
    setError('')
    if (!file) return
    let cancelled = false
    file
      .arrayBuffer()
      .then((buf) => {
        if (!cancelled) setEntries(readExif(buf))
      })
      .catch(() => {
        if (!cancelled) setError('Could not read this image')
      })
    return () => {
      cancelled = true
    }
  }, [file])

  async function clean() {
    if (!file) return
    setError('')
    setCleaned(null)
    setBusy(true)
    try {
      // Re-encoding through a canvas drops all EXIF/metadata.
      const fmt = file.type === 'image/png' ? 'png' : 'jpeg'
      const out = await getImageWorker().convert(file, { format: fmt, quality: 0.95 })
      setCleaned({ size: out.size })
      await saveBlob(out.blob, withExtension(file.name, `clean.${fmt === 'jpeg' ? 'jpg' : 'png'}`))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to clean metadata')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="EXIF Viewer & Cleaner"
      icon="📍"
      description="See the metadata a photo carries (camera, date, GPS) and strip it for privacy."
    >
      <DropZone accept="image/jpeg,image/png" files={files} onFiles={setFiles} hint="A JPEG photo" />

      {file && entries !== null && (
        <div className="mt-5">
          {entries.length === 0 ? (
            <p className="text-sm text-gray-400">No EXIF metadata found in this image.</p>
          ) : (
            <>
              {hasGps && (
                <p className="mb-3 rounded-lg bg-amber-500/15 px-3 py-2 text-sm text-amber-300">
                  ⚠️ This photo contains GPS location data.
                </p>
              )}
              <div className="space-y-1.5">
                {entries.map((e, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${
                      e.label === 'GPS Location' ? 'bg-amber-500/10' : 'bg-white/5'
                    }`}
                  >
                    <span className="text-xs text-gray-500">{e.label}</span>
                    <span className="truncate font-mono text-sm text-gray-100">{e.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {cleaned && (
        <p className="mt-4 text-sm text-green-400">
          Cleaned copy saved — {formatBytes(cleaned.size)}, no metadata.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {busy && (
        <div className="mt-4">
          <ProgressBar label="Cleaning…" />
        </div>
      )}

      <button
        onClick={clean}
        disabled={!file || busy}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Download copy without metadata
      </button>
    </ToolLayout>
  )
}
