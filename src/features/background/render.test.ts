import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_ADJUSTMENTS } from '@/features/adjustments/types'
import {
  DEFAULT_GALLERY_ID,
  GALLERY_BACKGROUNDS,
  getGalleryBackground,
  type GalleryBackgroundId
} from '@/features/background/gallery'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import type { LoadedImage } from '@/features/import/imageFile'
import { createMask } from '@/features/masks/types'
import { drawBackground, drawForeground, drawMaskWithPlacement } from './render'

function createContext() {
  const operations: string[] = []
  const gradientStops: Array<[number, string]> = []
  const gradient = {
    addColorStop: (offset: number, color: string) => {
      gradientStops.push([offset, color])
    }
  }
  const context = {
    operations,
    gradientStops,
    filter: 'none',
    fillStyle: '',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    drawImage: vi.fn(() => operations.push('drawImage')),
    fillRect: vi.fn(() => operations.push('fillRect')),
    getImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(4),
      width: 1,
      height: 1
    })),
    putImageData: vi.fn(),
    createLinearGradient: vi.fn(() => gradient)
  }
  return context as unknown as CanvasRenderingContext2D & typeof context
}

const source = {
  name: 'a.jpg',
  mimeType: 'image/jpeg',
  blob: new Blob(),
  bitmap: { width: 100, height: 100 } as ImageBitmap,
  width: 100,
  height: 100
} as LoadedImage

const baseInput = {
  source,
  crop: DEFAULT_CROP,
  background: DEFAULT_BACKGROUND,
  backgroundImage: null,
  cutoutEnabled: true,
  width: 200,
  height: 200
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('drawBackground', () => {
  it('draws the original image when cutout is disabled', () => {
    const context = createContext()
    drawBackground(context, { ...baseInput, cutoutEnabled: false })
    expect(context.drawImage).toHaveBeenCalled()
  })

  it('leaves the canvas empty for a transparent background', () => {
    const context = createContext()
    drawBackground(context, {
      ...baseInput,
      background: { ...DEFAULT_BACKGROUND, mode: 'transparent' }
    })
    expect(context.drawImage).not.toHaveBeenCalled()
    expect(context.fillRect).not.toHaveBeenCalled()
  })

  it('fills a solid background', () => {
    const context = createContext()
    drawBackground(context, {
      ...baseInput,
      background: { ...DEFAULT_BACKGROUND, mode: 'solid', color: '#ff0000' }
    })
    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 200, 200)
    expect(context.fillStyle).toBe('#ff0000')
  })

  it('creates a linear gradient', () => {
    const context = createContext()
    drawBackground(context, {
      ...baseInput,
      background: { ...DEFAULT_BACKGROUND, mode: 'gradient' }
    })
    expect(context.createLinearGradient).toHaveBeenCalled()
    expect(context.gradientStops).toHaveLength(2)
    expect(context.fillRect).toHaveBeenCalled()
  })

  it('blurs the original background', () => {
    const context = createContext()
    drawBackground(context, {
      ...baseInput,
      background: { ...DEFAULT_BACKGROUND, mode: 'blur', blurAmount: 20 }
    })
    expect(context.drawImage).toHaveBeenCalled()
    expect(context.filter).toContain('blur')
  })

  it('uses the custom background image when available', () => {
    const context = createContext()
    const image = { width: 50, height: 50 } as ImageBitmap
    drawBackground(context, {
      ...baseInput,
      background: { ...DEFAULT_BACKGROUND, mode: 'image' },
      backgroundImage: image
    })
    expect(context.drawImage).toHaveBeenCalledWith(
      image,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    )
  })

  it('falls back to the photo when no background image is set', () => {
    const context = createContext()
    drawBackground(context, {
      ...baseInput,
      background: { ...DEFAULT_BACKGROUND, mode: 'image' }
    })
    expect(context.drawImage).toHaveBeenCalled()
  })

  it('draws the selected gallery preset at the requested size', () => {
    const context = createContext()
    const draw = vi.spyOn(getGalleryBackground('aurora'), 'draw').mockImplementation(() => {})
    drawBackground(context, {
      ...baseInput,
      background: { ...DEFAULT_BACKGROUND, mode: 'gallery', galleryId: 'aurora' }
    })
    expect(draw).toHaveBeenCalledWith(context, 200, 200)
    expect(context.drawImage).not.toHaveBeenCalled()
  })

  it('draws each gallery preset by id', () => {
    for (const preset of GALLERY_BACKGROUNDS) {
      const context = createContext()
      const draw = vi.spyOn(preset, 'draw').mockImplementation(() => {})
      drawBackground(context, {
        ...baseInput,
        background: { ...DEFAULT_BACKGROUND, mode: 'gallery', galleryId: preset.id }
      })
      expect(draw, preset.id).toHaveBeenCalledWith(context, 200, 200)
    }
  })

  it('falls back to the default preset for an unknown gallery id', () => {
    const context = createContext()
    const draw = vi
      .spyOn(getGalleryBackground(DEFAULT_GALLERY_ID), 'draw')
      .mockImplementation(() => {})
    expect(() =>
      drawBackground(context, {
        ...baseInput,
        background: {
          ...DEFAULT_BACKGROUND,
          mode: 'gallery',
          galleryId: 'does-not-exist' as GalleryBackgroundId
        }
      })
    ).not.toThrow()
    expect(draw).toHaveBeenCalledWith(context, 200, 200)
    expect(context.drawImage).not.toHaveBeenCalled()
  })
})

describe('drawMaskWithPlacement', () => {
  it('applies the placement transform before drawing', () => {
    const context = createContext()
    const mask = { width: 50, height: 50 } as HTMLCanvasElement

    drawMaskWithPlacement(context, mask, 50, 50, DEFAULT_CROP, 200, 200)

    expect(context.translate).toHaveBeenCalled()
    expect(context.rotate).toHaveBeenCalled()
    expect(context.scale).toHaveBeenCalled()
    expect(context.drawImage).toHaveBeenCalled()
  })
})

describe('drawForeground', () => {
  it('draws the photo without a mask', () => {
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
    drawForeground(context, {
      source,
      crop: DEFAULT_CROP,
      mask: null,
      cutoutEnabled: false,
      adjustments: DEFAULT_ADJUSTMENTS,
      localMasks: [],
      width: 100,
      height: 100
    })
    expect(context.drawImage).toHaveBeenCalledTimes(2)
  })

  it('composites the mask with destination-in', () => {
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
    const mask = { width: 50, height: 50 } as HTMLCanvasElement

    drawForeground(context, {
      source,
      crop: DEFAULT_CROP,
      mask,
      cutoutEnabled: true,
      adjustments: DEFAULT_ADJUSTMENTS,
      localMasks: [],
      width: 100,
      height: 100
    })

    // drawCrop + mask + final composite
    expect(context.drawImage).toHaveBeenCalledTimes(3)
  })

  it('applies local masks after the cutout so subject masks see its alpha', () => {
    const context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
    const mask = { width: 50, height: 50 } as HTMLCanvasElement

    drawForeground(context, {
      source,
      crop: DEFAULT_CROP,
      mask,
      cutoutEnabled: true,
      adjustments: DEFAULT_ADJUSTMENTS,
      localMasks: [createMask('subject', 's1')],
      width: 100,
      height: 100
    })

    const maskDrawOrder = context.drawImage.mock.invocationCallOrder[1] ?? 0
    const readOrder = context.getImageData.mock.invocationCallOrder[0] ?? 0
    expect(readOrder).toBeGreaterThan(maskDrawOrder)
  })
})
