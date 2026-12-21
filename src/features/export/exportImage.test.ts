import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_ADJUSTMENTS } from '@/features/adjustments/types'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import { loadMaskCanvas, processMask } from '@/features/cutout/mask'
import { DEFAULT_CUTOUT } from '@/features/cutout/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import type { LoadedImage } from '@/features/import/imageFile'
import {
  assertExportSize,
  buildExportFileName,
  renderExportImage,
  type ExportInput
} from './exportImage'
import type { ExportSettings } from './presets'

vi.mock('@/features/cutout/mask', () => ({
  loadMaskCanvas: vi.fn(async () => ({ width: 10, height: 10 }) as HTMLCanvasElement),
  processMask: vi.fn(() => ({ width: 10, height: 10 }) as HTMLCanvasElement)
}))

function createContext() {
  const context = {
    filter: 'none',
    fillStyle: '',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    clip: vi.fn(),
    fillRect: vi.fn(),
    drawImage: vi.fn()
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

const settings: ExportSettings = {
  presetId: 'social',
  width: 100,
  height: 100,
  format: 'png',
  quality: 0.9,
  circular: false
}

const baseInput: ExportInput = {
  source,
  crop: DEFAULT_CROP,
  mask: null,
  cutout: DEFAULT_CUTOUT,
  background: DEFAULT_BACKGROUND,
  backgroundImage: null,
  adjustments: DEFAULT_ADJUSTMENTS,
  localMasks: []
}

function setUpCanvas(): CanvasRenderingContext2D & ReturnType<typeof createContext> {
  const context = createContext()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
    callback(new Blob(['x'], { type: 'image/png' }))
  )
  return context
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(loadMaskCanvas).mockClear()
  vi.mocked(processMask).mockClear()
})

describe('buildExportFileName', () => {
  it('formats the local timestamp and extension', () => {
    expect(buildExportFileName(new Date(2026, 11, 17, 9, 5), 'png')).toBe(
      'joysnap-20261217-0905.png'
    )
  })

  it('appends a suffix for batch exports', () => {
    expect(buildExportFileName(new Date(2026, 11, 17, 9, 5), 'png', 'social')).toBe(
      'joysnap-20261217-0905-social.png'
    )
  })
})

describe('assertExportSize', () => {
  it('accepts valid sizes', () => {
    expect(() => assertExportSize(800, 800)).not.toThrow()
    expect(() => assertExportSize(64, 4096)).not.toThrow()
  })

  it('rejects out-of-range or fractional sizes', () => {
    expect(() => assertExportSize(32, 800)).toThrow(/64–4096/)
    expect(() => assertExportSize(800, 5000)).toThrow(/64–4096/)
    expect(() => assertExportSize(800.5, 800)).toThrow(/64–4096/)
  })
})

describe('renderExportImage', () => {
  it('renders a PNG', async () => {
    const context = setUpCanvas()

    const blob = await renderExportImage(baseInput, settings)

    expect(blob).toBeInstanceOf(Blob)
    expect(context.drawImage).toHaveBeenCalled()
  })

  it('fills a white background for JPEG', async () => {
    const context = setUpCanvas()

    await renderExportImage(baseInput, { ...settings, format: 'jpeg' })

    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 100, 100)
  })

  it('clips circular output', async () => {
    const context = setUpCanvas()

    await renderExportImage(baseInput, { ...settings, circular: true })

    expect(context.arc).toHaveBeenCalled()
    expect(context.clip).toHaveBeenCalled()
  })

  async function renderWithMask(): Promise<void> {
    setUpCanvas()
    await renderExportImage(
      {
        ...baseInput,
        mask: { dataUrl: 'data:image/png;base64,AAA', width: 10, height: 10 },
        cutout: { ...DEFAULT_CUTOUT, enabled: true }
      },
      settings
    )
  }

  it('processes the mask when cutout is enabled', async () => {
    await renderWithMask()
    expect(loadMaskCanvas).toHaveBeenCalled()
    expect(processMask).toHaveBeenCalled()
  })

  it('rejects invalid sizes', async () => {
    await expect(renderExportImage(baseInput, { ...settings, width: 32 })).rejects.toThrow(
      /64–4096/
    )
  })

  it('rejects when the canvas cannot be created', async () => {
    await expect(renderExportImage(baseInput, settings)).rejects.toThrow('無法建立匯出畫布')
  })
})
