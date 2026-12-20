import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCanvas } from '@/lib/canvas'
import {
  createMaskFromCutout,
  loadImageElement,
  loadMaskCanvas,
  paintBrushDot,
  paintBrushStroke,
  processMask
} from './mask'

function createContext(overrides: Partial<CanvasRenderingContext2D> = {}) {
  const gradientStops: Array<[number, string]> = []
  const gradient = {
    addColorStop: (offset: number, color: string) => {
      gradientStops.push([offset, color])
    }
  }
  const context = {
    gradientStops,
    filter: 'none',
    fillStyle: '',
    globalCompositeOperation: 'source-over',
    save: vi.fn(),
    restore: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn((_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
      width,
      height
    })),
    putImageData: vi.fn(),
    createRadialGradient: vi.fn(() => gradient),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    ...overrides
  }
  return context as unknown as CanvasRenderingContext2D & typeof context
}

function useContext(context: CanvasRenderingContext2D): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createMaskFromCutout', () => {
  it('keeps the cutout alpha and forces white RGB', async () => {
    const data = new Uint8ClampedArray([10, 20, 30, 200, 40, 50, 60, 50])
    const context = createContext({
      getImageData: vi.fn(() => ({ data, width: 2, height: 1 }) as ImageData)
    })
    useContext(context)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,ABC')

    const mask = await createMaskFromCutout({ width: 2, height: 1 } as ImageBitmap)

    expect(mask).toEqual({ dataUrl: 'data:image/png;base64,ABC', width: 2, height: 1 })
    expect(Array.from(data)).toEqual([255, 255, 255, 200, 255, 255, 255, 50])
  })

  it('rejects when no canvas context is available', async () => {
    await expect(createMaskFromCutout({ width: 2, height: 1 } as ImageBitmap)).rejects.toThrow(
      '無法建立遮罩畫布'
    )
  })
})

describe('processMask', () => {
  it('applies feather and edge shift to the alpha channel', () => {
    const base = createCanvas(2, 1)
    const imageData = {
      data: new Uint8ClampedArray([255, 255, 255, 200, 255, 255, 255, 20]),
      width: 2,
      height: 1
    } as ImageData
    const context = createContext({ getImageData: vi.fn(() => imageData) })
    useContext(context)

    const result = processMask(base, 25, 10)

    expect(result.width).toBe(2)
    expect(context.drawImage).toHaveBeenCalled()
    expect(context.putImageData).toHaveBeenCalled()
    expect(imageData.data[3]).toBe(255)
    expect(imageData.data[7]).toBe(0)
  })

  it('skips pixel processing when no edge shift is set', () => {
    const base = createCanvas(2, 1)
    const context = createContext()
    useContext(context)

    processMask(base, 0, 0)

    expect(context.getImageData).not.toHaveBeenCalled()
  })
})

describe('paintBrush', () => {
  it('paints a soft dot with a radial gradient', () => {
    const context = createContext()

    paintBrushDot(context, { x: 5, y: 5 }, 4, 0.5, 'erase')

    expect(context.createRadialGradient).toHaveBeenCalledWith(5, 5, 2, 5, 5, 4)
    expect(context.fill).toHaveBeenCalled()
    expect(context.gradientStops).toEqual([
      [0, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)']
    ])
  })

  it('interpolates dots along a stroke', () => {
    const context = createContext()

    paintBrushStroke(context, { x: 0, y: 0 }, { x: 10, y: 0 }, 2, 0.5, 'restore')

    expect(context.createRadialGradient).toHaveBeenCalledTimes(10)
  })
})

describe('loadImageElement / loadMaskCanvas', () => {
  it('loads an image element', async () => {
    class FakeImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', FakeImage)

    await expect(loadImageElement('data:image/png;base64,AAA')).resolves.toBeInstanceOf(FakeImage)
  })

  it('rejects when the image fails to load', async () => {
    class FailingImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        queueMicrotask(() => this.onerror?.())
      }
    }
    vi.stubGlobal('Image', FailingImage)

    await expect(loadImageElement('data:image/png;base64,AAA')).rejects.toThrow('無法載入遮罩')
  })

  it('draws the mask image into a canvas', async () => {
    class FakeImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', FakeImage)
    const context = createContext()
    useContext(context)

    const canvas = await loadMaskCanvas({
      dataUrl: 'data:image/png;base64,AAA',
      width: 3,
      height: 2
    })

    expect(canvas.width).toBe(3)
    expect(canvas.height).toBe(2)
    expect(context.drawImage).toHaveBeenCalled()
  })
})
