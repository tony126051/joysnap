import { describe, expect, it } from 'vitest'
import { estimateWhiteBalance, applyTint } from './whiteBalance'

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

describe('estimateWhiteBalance', () => {
  it('偏暖圖（R>B）回傳負 temperature 與接近 0 的 tint', () => {
    const imageData = createImageData(4, 4, () => [200, 120, 80])
    const result = estimateWhiteBalance(imageData)
    expect(result.temperature).toBeLessThan(0)
    expect(Math.abs(result.tint)).toBeLessThan(50)
  })

  it('偏冷圖（B>R）回傳正 temperature', () => {
    const imageData = createImageData(4, 4, () => [80, 120, 200])
    const result = estimateWhiteBalance(imageData)
    expect(result.temperature).toBeGreaterThan(0)
  })

  it('中性灰回傳接近 0 的 temperature 與 tint', () => {
    const imageData = createImageData(4, 4, () => [128, 128, 128])
    const result = estimateWhiteBalance(imageData)
    expect(Math.abs(result.temperature)).toBeLessThan(5)
    expect(Math.abs(result.tint)).toBeLessThan(5)
  })

  it('偏綠圖（G 高）回傳正 tint', () => {
    const imageData = createImageData(4, 4, () => [100, 200, 100])
    const result = estimateWhiteBalance(imageData)
    expect(result.tint).toBeGreaterThan(0)
  })

  it('偏洋紅圖回傳負 tint', () => {
    const imageData = createImageData(4, 4, () => [200, 80, 150])
    const result = estimateWhiteBalance(imageData)
    expect(result.tint).toBeLessThan(0)
  })

  it('temperature 與 tint 皆落在 -100..100', () => {
    const imageData = createImageData(4, 4, () => [240, 40, 40])
    const result = estimateWhiteBalance(imageData)
    expect(result.temperature).toBeGreaterThanOrEqual(-100)
    expect(result.temperature).toBeLessThanOrEqual(100)
    expect(result.tint).toBeGreaterThanOrEqual(-100)
    expect(result.tint).toBeLessThanOrEqual(100)
  })
})

describe('applyTint', () => {
  it('tint=0 直接回傳輸入（no-op，不變更資料）', () => {
    const imageData = createImageData(2, 2, () => [100, 150, 200])
    const before = Array.from(imageData.data)
    const result = applyTint(imageData, 0)
    expect(result).toBe(imageData)
    expect(Array.from(result.data)).toEqual(before)
  })

  it('tint>0 降低 G 並略提 R+B', () => {
    const imageData = createImageData(1, 1, () => [100, 200, 100])
    const result = applyTint(imageData, 50)
    expect(result.data[1]).toBeLessThan(200)
    expect(result.data[0]).toBeGreaterThanOrEqual(100)
    expect(result.data[2]).toBeGreaterThanOrEqual(100)
  })

  it('tint<0 降低 R+B 並略提 G', () => {
    const imageData = createImageData(1, 1, () => [100, 100, 100])
    const result = applyTint(imageData, -50)
    expect(result.data[0]).toBeLessThan(100)
    expect(result.data[2]).toBeLessThan(100)
    expect(result.data[1]).toBeGreaterThanOrEqual(100)
  })

  it('結果皆 clamp 到 0~255（極端 tint 不溢位）', () => {
    const imageData = createImageData(1, 1, () => [255, 255, 255])
    const result = applyTint(imageData, 100)
    expect(result.data[0]).toBeGreaterThanOrEqual(0)
    expect(result.data[0]).toBeLessThanOrEqual(255)
    expect(result.data[1]).toBeGreaterThanOrEqual(0)
    expect(result.data[1]).toBeLessThanOrEqual(255)
    expect(result.data[2]).toBeGreaterThanOrEqual(0)
    expect(result.data[2]).toBeLessThanOrEqual(255)
  })
})
