// Минимальный ZIP без сжатия (метод 0): достаточно для PPTX, зависимостей не нужно.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export interface ZipFile {
  name: string
  data: string
}

export function zip(files: ZipFile[]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder()
  const entries = files.map((f) => {
    const data = enc.encode(f.data)
    return { name: enc.encode(f.name), data, crc: crc32(data) }
  })
  const localSize = entries.reduce((s, e) => s + 30 + e.name.length + e.data.length, 0)
  const centralSize = entries.reduce((s, e) => s + 46 + e.name.length, 0)
  const out = new Uint8Array(localSize + centralSize + 22)
  const v = new DataView(out.buffer)
  let o = 0
  const offsets: number[] = []
  const DATE = 0x21 // 1980-01-01
  for (const e of entries) {
    offsets.push(o)
    v.setUint32(o, 0x04034b50, true)
    v.setUint16(o + 4, 20, true)
    v.setUint16(o + 6, 0x0800, true) // имена в UTF-8
    v.setUint16(o + 8, 0, true)
    v.setUint16(o + 10, 0, true)
    v.setUint16(o + 12, DATE, true)
    v.setUint32(o + 14, e.crc, true)
    v.setUint32(o + 18, e.data.length, true)
    v.setUint32(o + 22, e.data.length, true)
    v.setUint16(o + 26, e.name.length, true)
    v.setUint16(o + 28, 0, true)
    out.set(e.name, o + 30)
    out.set(e.data, o + 30 + e.name.length)
    o += 30 + e.name.length + e.data.length
  }
  const centralStart = o
  entries.forEach((e, i) => {
    v.setUint32(o, 0x02014b50, true)
    v.setUint16(o + 4, 20, true)
    v.setUint16(o + 6, 20, true)
    v.setUint16(o + 8, 0x0800, true)
    v.setUint16(o + 10, 0, true)
    v.setUint16(o + 12, 0, true)
    v.setUint16(o + 14, DATE, true)
    v.setUint32(o + 16, e.crc, true)
    v.setUint32(o + 20, e.data.length, true)
    v.setUint32(o + 24, e.data.length, true)
    v.setUint16(o + 28, e.name.length, true)
    v.setUint32(o + 42, offsets[i], true)
    out.set(e.name, o + 46)
    o += 46 + e.name.length
  })
  v.setUint32(o, 0x06054b50, true)
  v.setUint16(o + 8, entries.length, true)
  v.setUint16(o + 10, entries.length, true)
  v.setUint32(o + 12, centralSize, true)
  v.setUint32(o + 16, centralStart, true)
  return out
}
