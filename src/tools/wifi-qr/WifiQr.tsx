import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import ToolLayout from '../../components/ToolLayout'
import { downloadBlob } from '../../lib/files'

type Enc = 'WPA' | 'WEP' | 'nopass'

/** Escape per the WIFI: QR spec — backslash-escape \ ; , : and ". */
function esc(s: string): string {
  return s.replace(/([\\;,:"])/g, '\\$1')
}

export default function WifiQr() {
  const [ssid, setSsid] = useState('')
  const [password, setPassword] = useState('')
  const [enc, setEnc] = useState<Enc>('WPA')
  const [hidden, setHidden] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState('')

  // WIFI:T:<enc>;S:<ssid>;P:<pass>;H:<hidden>;;
  const payload = ssid.trim()
    ? `WIFI:T:${enc};S:${esc(ssid)};${enc === 'nopass' ? '' : `P:${esc(password)};`}${
        hidden ? 'H:true;' : ''
      };`
    : ''

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!payload) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    QRCode.toCanvas(canvas, payload, { width: 512, margin: 2 }, (err) =>
      setError(err ? 'Could not generate QR' : ''),
    )
  }, [payload])

  function download() {
    canvasRef.current?.toBlob((blob) => {
      if (blob) downloadBlob(blob, `wifi-${ssid || 'qr'}.png`)
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="WiFi QR Code"
      icon="📶"
      description="Make a QR that joins a WiFi network when scanned. Nothing is sent anywhere."
    >
      <div className="space-y-4">
        <div>
          <label className="text-sm text-gray-400">Network name (SSID)</label>
          <input
            value={ssid}
            onChange={(e) => setSsid(e.target.value)}
            placeholder="MyWiFi"
            className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
          />
        </div>
        <div>
          <label className="text-sm text-gray-400">Security</label>
          <div className="mt-2 flex gap-2">
            {(['WPA', 'WEP', 'nopass'] as Enc[]).map((e) => (
              <button
                key={e}
                onClick={() => setEnc(e)}
                className={`rounded-lg px-4 py-1.5 text-sm ${
                  enc === e ? 'bg-violet-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {e === 'nopass' ? 'Open' : e}
              </button>
            ))}
          </div>
        </div>
        {enc !== 'nopass' && (
          <div>
            <label className="text-sm text-gray-400">Password</label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="network password"
              className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-gray-100 outline-none focus:border-violet-400"
            />
          </div>
        )}
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-200">
          <input
            type="checkbox"
            checked={hidden}
            onChange={(e) => setHidden(e.target.checked)}
            className="accent-violet-500"
          />
          Hidden network
        </label>
      </div>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      <div className="mt-6 flex justify-center">
        <canvas ref={canvasRef} className={`rounded-lg bg-white ${payload ? '' : 'hidden'}`} />
        {!payload && (
          <div className="flex h-48 w-48 items-center justify-center rounded-lg border border-dashed border-white/15 text-gray-600">
            Enter a network name
          </div>
        )}
      </div>

      <button
        onClick={download}
        disabled={!payload || !!error}
        className="mt-6 w-full rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Download PNG
      </button>
    </ToolLayout>
  )
}
