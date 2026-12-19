import { afterEach, describe, expect, it, vi } from 'vitest'
import { canvasToBlob, createCanvas, imageBitmapToDataUrl } from './canvas'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('createCanvas', () => {
  it('creates a canvas with the requested size', () => {
    const canvas = createCanvas(120, 80)
    expect(canvas.width).toBe(120)
    expect(canvas.height).toBe(80)
  })
})

describe('canvasToBlob', () => {
  it('resolves with the encoded blob', async () => {
    const canvas = createCanvas(10, 10)
    const blob = new Blob(['x'], { type: 'image/png' })
    vi.spyOn(canvas, 'toBlob').mockImplementation((callback) => callback(blob))

    await expect(canvasToBlob(canvas, 'image/png')).resolves.toBe(blob)
  })

  it('rejects when encoding fails', async () => {
    const canvas = createCanvas(10, 10)
    vi.spyOn(canvas, 'toBlob').mockImplementation((callback) => callback(null))

    await expect(canvasToBlob(canvas, 'image/png')).rejects.toThrow(/影像編碼失敗/)
  })
})

describe('imageBitmapToDataUrl', () => {
  it('draws the bitmap and returns a data URL', () => {
    const drawImage = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage
    } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/png;base64,AAA'
    )
    const image = { width: 4, height: 4 } as ImageBitmap

    expect(imageBitmapToDataUrl(image)).toBe('data:image/png;base64,AAA')
    expect(drawImage).toHaveBeenCalledWith(image, 0, 0)
  })

  it('returns null when no context is available', () => {
    expect(imageBitmapToDataUrl({ width: 4, height: 4 } as ImageBitmap)).toBeNull()
  })
})
