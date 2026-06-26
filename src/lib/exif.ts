/**
 * Minimal EXIF reader for JPEG files — pure JS, no deps. Parses the APP1/TIFF
 * block and pulls common tags (camera, date, exposure, GPS). Good enough to
 * show users what metadata a photo carries; not a full EXIF implementation.
 */

export interface ExifEntry {
  label: string
  value: string
}

const TAGS: Record<number, string> = {
  0x010f: 'Make',
  0x0110: 'Model',
  0x0112: 'Orientation',
  0x0132: 'Date/Time',
  0x8769: '__exifIFD',
  0x8825: '__gpsIFD',
  0x829a: 'Exposure Time',
  0x829d: 'F-Number',
  0x8827: 'ISO',
  0x9003: 'Date Taken',
  0x920a: 'Focal Length',
  0xa002: 'Image Width',
  0xa003: 'Image Height',
  0x0131: 'Software',
}

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }

export function hasJpegExif(bytes: Uint8Array): boolean {
  return bytes[0] === 0xff && bytes[1] === 0xd8
}

export function readExif(buf: ArrayBuffer): ExifEntry[] {
  const bytes = new Uint8Array(buf)
  if (!hasJpegExif(bytes)) return []
  const view = new DataView(buf)

  // Walk JPEG markers to find APP1 with an "Exif\0\0" header.
  let offset = 2
  let tiffStart = -1
  while (offset < bytes.length - 1) {
    if (view.getUint8(offset) !== 0xff) break
    const marker = view.getUint8(offset + 1)
    const size = view.getUint16(offset + 2)
    if (marker === 0xe1) {
      const header = offset + 4
      if (
        bytes[header] === 0x45 && // E
        bytes[header + 1] === 0x78 && // x
        bytes[header + 2] === 0x69 && // i
        bytes[header + 3] === 0x66 // f
      ) {
        tiffStart = header + 6
        break
      }
    }
    if (marker === 0xda) break // start of scan — no more metadata
    offset += 2 + size
  }
  if (tiffStart < 0) return []

  const little = view.getUint16(tiffStart) === 0x4949
  const u16 = (o: number) => view.getUint16(o, little)
  const u32 = (o: number) => view.getUint32(o, little)

  const readValue = (entryOff: number): { type: number; count: number; valueOff: number } => {
    const type = u16(entryOff + 2)
    const count = u32(entryOff + 4)
    const byteLen = (TYPE_SIZE[type] || 1) * count
    const valueOff = byteLen <= 4 ? entryOff + 8 : tiffStart + u32(entryOff + 8)
    return { type, count, valueOff }
  }

  const asString = (off: number, count: number) => {
    let s = ''
    for (let i = 0; i < count; i++) {
      const c = view.getUint8(off + i)
      if (c === 0) break
      s += String.fromCharCode(c)
    }
    return s.trim()
  }
  const asRational = (off: number) => u32(off) / (u32(off + 4) || 1)

  const out: ExifEntry[] = []
  const gps: Record<number, number[]> = {}
  let gpsRefs: Record<number, string> = {}

  const parseIFD = (ifdOff: number, gpsMode = false) => {
    const count = u16(ifdOff)
    let exifIFD = -1
    let gpsIFD = -1
    for (let i = 0; i < count; i++) {
      const entryOff = ifdOff + 2 + i * 12
      const tag = u16(entryOff)
      const { type, count: c, valueOff } = readValue(entryOff)
      if (tag === 0x8769) {
        exifIFD = tiffStart + u32(entryOff + 8)
        continue
      }
      if (tag === 0x8825) {
        gpsIFD = tiffStart + u32(entryOff + 8)
        continue
      }
      if (gpsMode) {
        if (type === 5) {
          const vals: number[] = []
          for (let k = 0; k < c; k++) vals.push(asRational(valueOff + k * 8))
          gps[tag] = vals
        } else if (type === 2) {
          gpsRefs[tag] = asString(valueOff, c)
        }
        continue
      }
      const label = TAGS[tag]
      if (!label || label.startsWith('__')) continue
      let value = ''
      if (type === 2) value = asString(valueOff, c)
      else if (type === 3) value = String(u16(valueOff))
      else if (type === 4) value = String(u32(valueOff))
      else if (type === 5) value = asRational(valueOff).toString()
      if (value) out.push({ label, value })
    }
    if (exifIFD > 0) parseIFD(exifIFD)
    if (gpsIFD > 0) parseIFD(gpsIFD, true)
  }

  try {
    parseIFD(tiffStart + u32(tiffStart + 4))
  } catch {
    return out
  }

  // Convert GPS DMS rationals to decimal degrees.
  const toDeg = (dms: number[] | undefined, ref: string | undefined) => {
    if (!dms || dms.length < 3) return null
    let d = dms[0] + dms[1] / 60 + dms[2] / 3600
    if (ref === 'S' || ref === 'W') d = -d
    return d
  }
  const lat = toDeg(gps[2], gpsRefs[1])
  const lon = toDeg(gps[4], gpsRefs[3])
  if (lat !== null && lon !== null) {
    out.push({ label: 'GPS Location', value: `${lat.toFixed(6)}, ${lon.toFixed(6)}` })
  }

  return out
}
