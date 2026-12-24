import { afterEach, describe, expect, it, vi } from 'vitest'
import { SEGMENTATION_CONFIG } from './segmentationConfig'
import { MAX_SEGMENTATION_INPUT, prepareSegmentationSource } from './prepareSource'

describe('cutout performance configuration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('uses the quantized INT8 model to cut download and inference cost', () => {
    expect(SEGMENTATION_CONFIG.model).toBe('isnet_quint8')
    expect(SEGMENTATION_CONFIG.proxyToWorker).toBe(false)
  })

  it('downscales to the model inference resolution of 1024px', () => {
    expect(MAX_SEGMENTATION_INPUT).toBe(1024)
  })

  it('keeps small images unchanged and resizes large ones to 1024', async () => {
    let width = 2048
    let height = 1024
    vi.stubGlobal(
      'createImageBitmap',
      async () => ({ width, height, close: () => undefined }) as unknown as ImageBitmap
    )

    const drawn: Array<{ w: number; h: number }> = []
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        drawImage: (_image: unknown, _x: number, _y: number, w: number, h: number) => {
          drawn.push({ w, h })
        }
      }),
      toBlob: (callback: (blob: Blob | null) => void, type: string) => {
        callback(new Blob(['mock'], { type }))
      }
    }
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as unknown as HTMLCanvasElement)

    const smallBlob = new Blob(['small'], { type: 'image/jpeg' })
    width = 800
    height = 600
    expect(await prepareSegmentationSource(smallBlob)).toBe(smallBlob)
    expect(drawn).toHaveLength(0)

    width = 2048
    height = 1024
    const prepared = await prepareSegmentationSource(new Blob(['large'], { type: 'image/jpeg' }))
    expect(prepared.type).toBe('image/png')
    expect(drawn[0]).toEqual({ w: 1024, h: 512 })
  })
})
