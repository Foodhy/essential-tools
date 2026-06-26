export type HashAlgo = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'

export const HASH_ALGOS: HashAlgo[] = ['SHA-256', 'SHA-1', 'SHA-384', 'SHA-512']

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hashBuffer(data: ArrayBuffer, algo: HashAlgo): Promise<string> {
  const digest = await crypto.subtle.digest(algo, data)
  return toHex(digest)
}

export async function hashText(text: string, algo: HashAlgo): Promise<string> {
  return hashBuffer(new TextEncoder().encode(text).buffer as ArrayBuffer, algo)
}
