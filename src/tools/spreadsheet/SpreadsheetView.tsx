import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import ToolLayout from '../../components/ToolLayout'
import DropZone from '../../components/DropZone'
import { downloadBlob, withExtension } from '../../lib/files'

export default function SpreadsheetView() {
  const [files, setFiles] = useState<File[]>([])
  const [wb, setWb] = useState<XLSX.WorkBook | null>(null)
  const [sheet, setSheet] = useState('')
  const [error, setError] = useState('')

  const file = files[0]

  useEffect(() => {
    setWb(null)
    setSheet('')
    setError('')
    if (!file) return
    let cancelled = false
    file
      .arrayBuffer()
      .then((buf) => {
        if (cancelled) return
        const book = XLSX.read(buf)
        setWb(book)
        setSheet(book.SheetNames[0] ?? '')
      })
      .catch(() => {
        if (!cancelled) setError('Could not read this spreadsheet')
      })
    return () => {
      cancelled = true
    }
  }, [file])

  const rows = useMemo<string[][]>(() => {
    if (!wb || !sheet) return []
    const ws = wb.Sheets[sheet]
    return XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }) as string[][]
  }, [wb, sheet])

  function exportCsv() {
    if (!wb || !sheet) return
    const csv = XLSX.utils.sheet_to_csv(wb.Sheets[sheet])
    downloadBlob(new Blob([csv], { type: 'text/csv' }), withExtension(file.name, `${sheet}.csv`))
  }
  function exportJson() {
    if (!wb || !sheet) return
    const json = JSON.stringify(XLSX.utils.sheet_to_json(wb.Sheets[sheet], { defval: '' }), null, 2)
    downloadBlob(new Blob([json], { type: 'application/json' }), withExtension(file.name, `${sheet}.json`))
  }

  const MAX_ROWS = 200

  return (
    <ToolLayout
      title="Spreadsheet Viewer"
      icon="📊"
      description="Open Excel/CSV files and export a sheet to CSV or JSON — offline."
    >
      <DropZone
        accept=".xlsx,.xls,.csv,.ods"
        files={files}
        onFiles={setFiles}
        hint="An .xlsx, .xls, .csv or .ods file"
        preview={false}
      />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {wb && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-2">
            {wb.SheetNames.length > 1 && (
              <select
                value={sheet}
                onChange={(e) => setSheet(e.target.value)}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-violet-400"
              >
                {wb.SheetNames.map((n) => (
                  <option key={n} value={n} className="bg-neutral-900">
                    {n}
                  </option>
                ))}
              </select>
            )}
            <span className="text-sm text-gray-500">{rows.length} rows</span>
            <div className="ml-auto flex gap-2">
              <button
                onClick={exportCsv}
                className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
              >
                Export CSV
              </button>
              <button
                onClick={exportJson}
                className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
              >
                Export JSON
              </button>
            </div>
          </div>

          <div className="mt-3 max-h-[30rem] overflow-auto rounded-lg border border-white/10">
            <table className="w-full border-collapse text-sm">
              <tbody>
                {rows.slice(0, MAX_ROWS).map((row, i) => (
                  <tr key={i} className={i === 0 ? 'bg-white/10 font-medium' : 'odd:bg-white/[0.02]'}>
                    {row.map((cell, j) => (
                      <td key={j} className="whitespace-nowrap border border-white/10 px-3 py-1.5 text-gray-200">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > MAX_ROWS && (
            <p className="mt-2 text-xs text-amber-400">
              Showing first {MAX_ROWS} rows. Export to get everything.
            </p>
          )}
        </div>
      )}
    </ToolLayout>
  )
}
