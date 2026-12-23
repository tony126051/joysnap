import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCanvas } from '@/lib/canvas'
import { applyAdjustments, buildFilterString } from './render'
import { DEFAULT_ADJUSTMENTS } from './types'

function createContext(overrides: Partial<CanvasRenderingContext2D> = {}) {
  const context = {
    filter: 'none',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '',
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    getImageData: vi.fn((_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4).fill(120),
      width,
      height
    })),
    putImageData: vi.fn(),
    ...overrides
  }
  return context as unknown as CanvasRenderingContext2D & typeof context
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('buildFilterString', () => {
  it('produces neutral filters for default adjustments', () => {
    expect(buildFilterString(DEFAULT_ADJUSTMENTS)).toBe(
      'brightness(1.000) contrast(1.000) saturate(1.000)'
    )
  })

  it('maps adjustments to filter factors', () => {
    const filter = buildFilterString({
      ...DEFAULT_ADJUSTMENTS,
      brightness: 20,
      contrast: -50,
      saturation: 100
    })
    expect(filter).toContain('brightness(1.200)')
    expect(filter).toContain('contrast(0.500)')
    expect(filter).toContain('saturate(2.000)')
  })

  it('never produces negative factors', () => {
    const filter = buildFilterString({
      ...DEFAULT_ADJUSTMENTS,
      brightness: -200,
      contrast: -200,
      saturation: -200
    })
    expect(filter).toBe('brightness(0.000) contrast(0.000) saturate(0.000)')
  })
})

describe('applyAdjustments', () => {
  it('does nothing for default adjustments', () => {
    const canvas = createCanvas(4, 4)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, DEFAULT_ADJUSTMENTS)

    expect(context.drawImage).not.toHaveBeenCalled()
  })

  it('returns early when no context is available', () => {
    const canvas = createCanvas(4, 4)
    expect(() => applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, brightness: 10 })).not.toThrow()
  })

  it('draws with color filters', () => {
    const canvas = createCanvas(4, 4)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, {
      ...DEFAULT_ADJUSTMENTS,
      brightness: 20,
      contrast: 10,
      saturation: 30
    })

    expect(context.drawImage).toHaveBeenCalled()
  })

  it('tints for temperature', () => {
    const canvas = createCanvas(4, 4)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, temperature: 50 })

    expect(context.fillRect).toHaveBeenCalled()
    expect(context.globalCompositeOperation).toBe('source-over')
  })

  it('blends a smoothed copy', () => {
    const canvas = createCanvas(4, 4)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, smooth: 50 })

    // 原圖 + 模糊來源 + 疊加模糊層 + 輸出
    expect(context.drawImage).toHaveBeenCalledTimes(4)
  })

  it('sharpens pixels', () => {
    const canvas = createCanvas(3, 3)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, sharpen: 50 })

    expect(context.getImageData).toHaveBeenCalled()
    expect(context.putImageData).toHaveBeenCalled()
  })

  it('combines comic and line art in one pixel pass', () => {
    const canvas = createCanvas(3, 3)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, comic: 50, lineArt: 50 })

    expect(context.getImageData).toHaveBeenCalledTimes(1)
  })

  it('applies line art on its own', () => {
    const canvas = createCanvas(3, 3)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, lineArt: 30 })

    expect(context.putImageData).toHaveBeenCalled()
  })

  it('sharpens with a mask and reduces noise', () => {
    const canvas = createCanvas(5, 5)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, {
      ...DEFAULT_ADJUSTMENTS,
      sharpen: 50,
      sharpenMask: 100,
      noiseLuma: 40,
      noiseColor: 40
    })

    expect(context.putImageData).toHaveBeenCalled()
  })

  it('tint and skinTone trigger the pixel pass (needsPixelPass)', () => {
    const canvas = createCanvas(3, 3)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, tint: 40 })

    expect(context.getImageData).toHaveBeenCalled()
    expect(context.putImageData).toHaveBeenCalled()
  })

  it('skinTone triggers the pixel pass (needsPixelPass)', () => {
    const canvas = createCanvas(3, 3)
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    applyAdjustments(canvas, { ...DEFAULT_ADJUSTMENTS, skinTone: 40 })

    expect(context.getImageData).toHaveBeenCalled()
    expect(context.putImageData).toHaveBeenCalled()
  })
})
