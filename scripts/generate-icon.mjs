import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const SIZE = Number(process.argv[2] ?? 1024)
const OUTPUT = process.argv[3] ?? 'build/icon.png'
const SCALE = SIZE / 1024
const RADIUS = 220 * SCALE

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])))
  return Buffer.concat([length, typeBuffer, data, crc])
}

function insideRoundedRect(x, y) {
  const dx = Math.max(RADIUS - x, x - (SIZE - RADIUS), 0)
  const dy = Math.max(RADIUS - y, y - (SIZE - RADIUS), 0)
  return dx * dx + dy * dy <= RADIUS * RADIUS
}

function insideSparkle(x, y, cx, cy, radius) {
  const dx = Math.abs(x - cx) / radius
  const dy = Math.abs(y - cy) / radius
  return Math.sqrt(dx) + Math.sqrt(dy) <= 1
}

function mix(a, b, amount) {
  return Math.round(a + (b - a) * amount)
}

const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))

for (let y = 0; y < SIZE; y += 1) {
  const rowStart = y * (SIZE * 4 + 1)
  raw[rowStart] = 0 // filter: none
  for (let x = 0; x < SIZE; x += 1) {
    let background = 0
    let sparkle = 0
    for (const [offsetX, offsetY] of [
      [0.25, 0.25],
      [0.75, 0.25],
      [0.25, 0.75],
      [0.75, 0.75]
    ]) {
      const sampleX = x + offsetX
      const sampleY = y + offsetY
      if (insideRoundedRect(sampleX, sampleY)) background += 1
      if (
        insideSparkle(sampleX, sampleY, 470 * SCALE, 520 * SCALE, 330 * SCALE) ||
        insideSparkle(sampleX, sampleY, 760 * SCALE, 250 * SCALE, 120 * SCALE)
      ) {
        sparkle += 1
      }
    }
    background /= 4
    sparkle /= 4

    const t = (x + y) / (2 * SIZE)
    const red = mix(251, 244, t)
    const green = mix(146, 63, t)
    const blue = mix(60, 94, t)
    const index = rowStart + 1 + x * 4
    raw[index] = mix(red, 255, sparkle)
    raw[index + 1] = mix(green, 255, sparkle)
    raw[index + 2] = mix(blue, 255, sparkle)
    raw[index + 3] = Math.round(background * 255)
  }
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0)
ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 6 // RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
])

mkdirSync(dirname(OUTPUT), { recursive: true })
writeFileSync(OUTPUT, png)
console.log(`${OUTPUT} (${SIZE}×${SIZE}, ${(png.length / 1024).toFixed(1)} KB)`)
