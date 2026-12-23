import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import { DEFAULT_ADJUSTMENTS } from '@/features/adjustments/types'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import { DEFAULT_EXPORT_SETTINGS } from '@/features/export/presets'
import { DEFAULT_MASK_BRUSH } from '@/features/masks/types'
import type { LoadedImage } from '@/features/import/imageFile'
import { useEditorStore } from '@/stores/editorStore'
import * as whiteBalance from '@/features/adjustments/whiteBalance'
import { AdjustmentsPanel } from './AdjustmentsPanel'

function createSource(): LoadedImage {
  return {
    name: 'portrait.jpg',
    mimeType: 'image/jpeg',
    blob: new Blob(['x'], { type: 'image/jpeg' }),
    bitmap: { width: 200, height: 200, close: () => {} } as unknown as ImageBitmap,
    width: 200,
    height: 200
  }
}

function mockCanvasGetContext(imageData: ImageData): void {
  const context = {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => imageData),
    putImageData: vi.fn(),
    width: imageData.width,
    height: imageData.height,
    filter: '',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '',
    fillRect: vi.fn(),
    clearRect: vi.fn()
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D
  )
}

beforeEach(() => {
  useEditorStore.setState({
    source: null,
    adjustments: DEFAULT_ADJUSTMENTS,
    filterId: null,
    crop: DEFAULT_CROP,
    background: DEFAULT_BACKGROUND,
    backgroundImage: null,
    localMasks: [],
    maskBrush: DEFAULT_MASK_BRUSH,
    exportSettings: DEFAULT_EXPORT_SETTINGS
  })
  useEditorStore.temporal.getState().clear()
  vi.restoreAllMocks()
})

describe('AdjustmentsPanel white balance', () => {
  it('renders tint and skin tone sliders in the color group', () => {
    render(<AdjustmentsPanel />)

    expect(screen.getByRole('slider', { name: '品紅↔綠' })).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: '膚色校正' })).toBeInTheDocument()
  })

  it('renders the auto white balance button with an aria-label', () => {
    render(<AdjustmentsPanel />)

    const button = screen.getByRole('button', { name: '自動白平衡' })
    expect(button).toHaveAttribute('aria-label', '自動白平衡')
  })

  it('disables the auto white balance button when there is no source', () => {
    render(<AdjustmentsPanel />)

    expect(screen.getByRole('button', { name: '自動白平衡' })).toBeDisabled()
  })

  it('clicking the auto white balance button estimates and writes temperature/tint to the store', async () => {
    const user = userEvent.setup()
    const estimate = vi
      .spyOn(whiteBalance, 'estimateWhiteBalance')
      .mockReturnValue({ temperature: 12, tint: -3 })

    const imageData = {
      data: new Uint8ClampedArray([128, 128, 128, 255]),
      width: 1,
      height: 1
    } as unknown as ImageData
    mockCanvasGetContext(imageData)

    useEditorStore.setState({ source: createSource() })
    render(<AdjustmentsPanel />)

    await user.click(screen.getByRole('button', { name: '自動白平衡' }))

    expect(estimate).toHaveBeenCalledTimes(1)
    expect(useEditorStore.getState().adjustments.temperature).toBe(12)
    expect(useEditorStore.getState().adjustments.tint).toBe(-3)
  })
})
