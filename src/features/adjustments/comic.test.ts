import { describe, expect, it } from 'vitest'
import { comicize } from './comic'

function createImageData(width: number, height: number, fill: [number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < width * height; index += 1) {
    data[index * 4] = fill[0]
    data[index * 4 + 1] = fill[1]
    data[index * 4 + 2] = fill[2]
    data[index * 4 + 3] = 255
  }
  return { data, width, height } as ImageData
}

describe('comicize', () => {
  it('returns the input unchanged at strength 0', () => {
    const imageData = createImageData(3, 3, [100, 120, 140])
    const before = Array.from(imageData.data)

    expect(comicize(imageData, 0)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })

  it('posterizes colors', () => {
    const imageData = createImageData(3, 3, [130, 130, 130])

    comicize(imageData, 100)

    // levels = 4 → step 85；130 → 170
    expect(imageData.data[0]).toBe(170)
    expect(imageData.data[1]).toBe(170)
    expect(imageData.data[2]).toBe(170)
  })

  it('draws ink along edges', () => {
    const width = 5
    const height = 5
    const imageData = createImageData(width, height, [255, 255, 255])
    for (let y = 0; y < height; y += 1) {
      for (let x = 2; x < width; x += 1) {
        const offset = (y * width + x) * 4
        imageData.data[offset] = 0
        imageData.data[offset + 1] = 0
        imageData.data[offset + 2] = 0
      }
    }

    comicize(imageData, 100)

    // 邊界左側的白色像素應被描黑
    const edgeOffset = (2 * width + 1) * 4
    expect(imageData.data[edgeOffset]).toBeLessThan(255)
  })

  it('keeps the image dimensions and alpha', () => {
    const imageData = createImageData(4, 2, [10, 20, 30])

    comicize(imageData, 50)

    expect(imageData.width).toBe(4)
    expect(imageData.height).toBe(2)
    expect(imageData.data[3]).toBe(255)
  })

  it('handles a single-pixel image', () => {
    const imageData = createImageData(1, 1, [130, 130, 130])

    comicize(imageData, 100)

    expect(imageData.data[0]).toBe(170)
  })
})
