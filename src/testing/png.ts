/// <reference types="node" />
import { deflateSync, inflateSync } from 'node:zlib'

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i += 1) {
    c = (CRC_TABLE[(c ^ (bytes[i] ?? 0)) & 0xff] ?? 0) ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function writeUint32BE(target: Uint8Array, offset: number, value: number): void {
  target[offset] = (value >>> 24) & 0xff
  target[offset + 1] = (value >>> 16) & 0xff
  target[offset + 2] = (value >>> 8) & 0xff
  target[offset + 3] = value & 0xff
}

function readUint32BE(source: Uint8Array, offset: number): number {
  return (
    (((source[offset] ?? 0) << 24) |
      ((source[offset + 1] ?? 0) << 16) |
      ((source[offset + 2] ?? 0) << 8) |
      (source[offset + 3] ?? 0)) >>>
    0
  )
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length)
  writeUint32BE(chunk, 0, data.length)
  for (let i = 0; i < 4; i += 1) {
    chunk[4 + i] = type.charCodeAt(i)
  }
  chunk.set(data, 8)
  const crc = crc32(chunk.subarray(4, 8 + data.length))
  writeUint32BE(chunk, 8 + data.length, crc)
  return chunk
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

/** Encodes an RGBA ImageData buffer into a lossless 8-bit PNG byte array. */
export function encodePng(imageData: ImageData): Uint8Array {
  const { width, height, data } = imageData
  const stride = width * 4
  const raw = new Uint8Array(height * (1 + stride))

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (1 + stride)
    raw[rowStart] = 0 // Filter type 0 (None)
    raw.set(data.subarray(y * stride, (y + 1) * stride), rowStart + 1)
  }

  const ihdr = new Uint8Array(13)
  writeUint32BE(ihdr, 0, width)
  writeUint32BE(ihdr, 4, height)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0 // compression
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // interlace

  const compressed = deflateSync(raw)
  const ihdrChunk = makeChunk('IHDR', ihdr)
  const idatChunk = makeChunk('IDAT', compressed)
  const iendChunk = makeChunk('IEND', new Uint8Array(0))

  const output = new Uint8Array(
    PNG_SIGNATURE.length + ihdrChunk.length + idatChunk.length + iendChunk.length
  )
  let offset = 0
  output.set(PNG_SIGNATURE, offset)
  offset += PNG_SIGNATURE.length
  output.set(ihdrChunk, offset)
  offset += ihdrChunk.length
  output.set(idatChunk, offset)
  offset += idatChunk.length
  output.set(iendChunk, offset)
  return output
}

/** Decodes an 8-bit RGBA PNG byte array into an ImageData-compatible object. */
export function decodePng(bytes: Uint8Array): ImageData {
  if (bytes.length < 8) {
    throw new Error('Invalid PNG: buffer too short')
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      throw new Error('Invalid PNG: signature mismatch')
    }
  }

  let offset = 8
  let width = 0
  let height = 0
  const idatParts: Uint8Array[] = []

  while (offset + 12 <= bytes.length) {
    const length = readUint32BE(bytes, offset)
    const type = String.fromCharCode(
      bytes[offset + 4] ?? 0,
      bytes[offset + 5] ?? 0,
      bytes[offset + 6] ?? 0,
      bytes[offset + 7] ?? 0
    )
    const dataStart = offset + 8
    const dataEnd = dataStart + length
    if (dataEnd + 4 > bytes.length) {
      throw new Error(`Invalid PNG: truncated ${type} chunk`)
    }
    const expectedCrc = readUint32BE(bytes, dataEnd)
    const actualCrc = crc32(bytes.subarray(offset + 4, dataEnd))
    if (expectedCrc !== actualCrc) {
      throw new Error(`Invalid PNG: CRC mismatch in ${type} chunk`)
    }

    const chunkData = bytes.subarray(dataStart, dataEnd)
    if (type === 'IHDR') {
      width = readUint32BE(chunkData, 0)
      height = readUint32BE(chunkData, 4)
      const bitDepth = chunkData[8]
      const colorType = chunkData[9]
      const interlace = chunkData[12]
      if (bitDepth !== 8 || colorType !== 6 || interlace !== 0) {
        throw new Error(
          `Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType}, interlace=${interlace})`
        )
      }
    } else if (type === 'IDAT') {
      idatParts.push(chunkData)
    } else if (type === 'IEND') {
      break
    }

    offset = dataEnd + 4
  }

  if (width <= 0 || height <= 0 || idatParts.length === 0) {
    throw new Error('Invalid PNG: missing IHDR or IDAT')
  }

  const totalIdat = idatParts.reduce((sum, part) => sum + part.length, 0)
  const compressed = new Uint8Array(totalIdat)
  let idatOffset = 0
  for (const part of idatParts) {
    compressed.set(part, idatOffset)
    idatOffset += part.length
  }

  const raw = inflateSync(compressed)
  const stride = width * 4
  const expectedRawLength = height * (1 + stride)
  if (raw.length !== expectedRawLength) {
    throw new Error(`Invalid PNG: unexpected raw length ${raw.length} !== ${expectedRawLength}`)
  }

  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    const rowIn = y * (1 + stride)
    const filterType = raw[rowIn] ?? 0
    const rowOut = y * stride

    for (let x = 0; x < stride; x += 1) {
      const value = raw[rowIn + 1 + x] ?? 0
      const a = x >= 4 ? (data[rowOut + x - 4] ?? 0) : 0
      const b = y > 0 ? (data[rowOut - stride + x] ?? 0) : 0
      const c = y > 0 && x >= 4 ? (data[rowOut - stride + x - 4] ?? 0) : 0

      let recon = value
      if (filterType === 1) {
        recon = (value + a) & 0xff
      } else if (filterType === 2) {
        recon = (value + b) & 0xff
      } else if (filterType === 3) {
        recon = (value + ((a + b) >> 1)) & 0xff
      } else if (filterType === 4) {
        recon = (value + paethPredictor(a, b, c)) & 0xff
      } else if (filterType !== 0) {
        throw new Error(`Unsupported PNG filter type ${filterType}`)
      }
      data[rowOut + x] = recon
    }
  }

  return { data, width, height } as ImageData
}
