import { describe, expect, it } from 'vitest'
import { applySkinTone } from './skinTone'

function createImageData(
  width: number,
  height: number,
  pixel: (x: number, y: number) => [number, number, number]
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue] = pixel(x, y)
      const offset = (y * width + x) * 4
      data[offset] = red
      data[offset + 1] = green
      data[offset + 2] = blue
      data[offset + 3] = 255
    }
  }
  return { data, width, height } as ImageData
}

describe('applySkinTone', () => {
  it('strength=0 直接回傳輸入（no-op，不變更資料）', () => {
    const imageData = createImageData(2, 2, () => [210, 160, 130])
    const before = Array.from(imageData.data)
    const result = applySkinTone(imageData, 0)
    expect(result).toBe(imageData)
    expect(Array.from(result.data)).toEqual(before)
  })

  it('僅膚色像素被校正，非膚色不變', () => {
    const imageData = createImageData(3, 1, (x) => {
      if (x === 0) return [210, 160, 130] // 膚色
      if (x === 1) return [0, 0, 200] // 純藍，非膚色
      return [128, 128, 128] // 中性灰，非膚色
    })
    const before = Array.from(imageData.data)
    const result = applySkinTone(imageData, 100)

    // 膚色像素：R 提升、B 降低
    expect(result.data[0]!).toBeGreaterThan(before[0]!)
    expect(result.data[2]!).toBeLessThan(before[2]!)

    // 純藍不變
    expect(result.data[4]!).toBe(before[4]!)
    expect(result.data[5]!).toBe(before[5]!)
    expect(result.data[6]!).toBe(before[6]!)

    // 中性灰不變
    expect(result.data[8]).toBe(before[8])
    expect(result.data[9]).toBe(before[9])
    expect(result.data[10]).toBe(before[10])
  })

  it('強度線性：strength=50 的變化約為 strength=100 的一半', () => {
    const base = createImageData(1, 1, () => [210, 160, 130])
    const half = applySkinTone(createImageData(1, 1, () => [210, 160, 130]), 50)
    const full = applySkinTone(createImageData(1, 1, () => [210, 160, 130]), 100)

    const halfDelta = Math.abs(half.data[0]! - base.data[0]!)
    const fullDelta = Math.abs(full.data[0]! - base.data[0]!)
    expect(halfDelta).toBeGreaterThan(0)
    expect(fullDelta).toBeGreaterThan(halfDelta)
    expect(Math.abs(halfDelta - fullDelta / 2)).toBeLessThanOrEqual(2)
  })

  it('結果皆 clamp 到 0~255', () => {
    const imageData = createImageData(1, 1, () => [255, 10, 250])
    const result = applySkinTone(imageData, 100)
    for (let i = 0; i < 3; i += 1) {
      expect(result.data[i]).toBeGreaterThanOrEqual(0)
      expect(result.data[i]).toBeLessThanOrEqual(255)
    }
  })
})
