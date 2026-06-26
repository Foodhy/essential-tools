import { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

// base64url → UTF-8 string
function b64urlDecode(part: string): string {
  let s = part.replace(/-/g, '+').replace(/_/g, '/')
  while (s.length % 4) s += '='
  return decodeURIComponent(escape(atob(s)))
}

function CopyButton({ value }: { value: string }) {
  return (
    <button
      onClick={() => navigator.clipboard.writeText(value)}
      className="rounded bg-white/10 px-3 py-1 text-xs text-gray-200 hover:bg-white/20"
    >
      Copy
    </button>
  )
}

export default function JwtDecoder() {
  const [token, setToken] = useState('')

  let header = ''
  let payload = ''
  let payloadObj: Record<string, unknown> | null = null
  let error = ''

  if (token.trim()) {
    try {
      const parts = token.trim().split('.')
      if (parts.length < 2) throw new Error('A JWT has at least two dot-separated parts.')
      const h = JSON.parse(b64urlDecode(parts[0]))
      const p = JSON.parse(b64urlDecode(parts[1]))
      header = JSON.stringify(h, null, 2)
      payload = JSON.stringify(p, null, 2)
      payloadObj = p
    } catch {
      error = 'Invalid token — could not decode header/payload.'
    }
  }

  const exp = typeof payloadObj?.exp === 'number' ? payloadObj.exp : null
  const iat = typeof payloadObj?.iat === 'number' ? payloadObj.iat : null

  return (
    <ToolLayout
      title="JWT Decoder"
      icon="🎫"
      description="Decode a JWT's header and payload locally. No signature verification, nothing leaves your device."
    >
      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        rows={4}
        placeholder="Paste a JWT (eyJ…)"
        className="w-full resize-y rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-sm text-gray-100 outline-none focus:border-violet-400"
      />

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {!error && header && (
        <div className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm text-gray-400">Header</label>
              <CopyButton value={header} />
            </div>
            <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
              {header}
            </pre>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm text-gray-400">Payload</label>
              <CopyButton value={payload} />
            </div>
            <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-black/40 p-3 font-mono text-sm text-green-300">
              {payload}
            </pre>
            {iat !== null && (
              <p className="mt-2 text-xs text-gray-500">Issued: {new Date(iat * 1000).toString()}</p>
            )}
            {exp !== null && (
              <p className="mt-1 text-xs text-gray-500">Expires: {new Date(exp * 1000).toString()}</p>
            )}
          </div>
        </div>
      )}
    </ToolLayout>
  )
}
