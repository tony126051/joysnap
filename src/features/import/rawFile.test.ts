import { afterEach, describe, expect, it, vi } from 'vitest'

const librawMocks = vi.hoisted(() => ({
  open: vi.fn(),
  imageData: vi.fn(),
  dispose: vi.fn()
}))

vi.mock('libraw-wasm', () => ({
  default: class {
    open = librawMocks.open
    imageData = librawMocks.imageData
    dispose = librawMocks.dispose
  }
}))

import { decodeRawFile } from './rawFile'

function createContext(): CanvasRenderingContext2D {
  return {
    createImageData: (width: number, height: number) =>
      ({ data: new Uint8ClampedArray(width * height * 4), width, height }) as ImageData,
    putImageData: vi.fn()
  } as unknown as CanvasRenderingContext2D
}

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('decodeRawFile', () => {
  it('converts RGB pixels into a PNG blob', async () => {
    librawMocks.open.mockResolvedValue(undefined)
    librawMocks.imageData.mockResolvedValue({
      width: 2,
      height: 1,
      colors: 3,
      bits: 8,
      dataSize: 6,
      data: new Uint8Array([10, 20, 30, 40, 50, 60])
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createContext())
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
      callback(new Blob(['x'], { type: 'image/png' }))
    )

    const result = await decodeRawFile(new File([new Uint8Array([1, 2, 3])], 'a.arw'))

    expect(result.width).toBe(2)
    expect(result.height).toBe(1)
    expect(result.blob).toBeInstanceOf(Blob)
    expect(librawMocks.dispose).toHaveBeenCalled()
  })

  it('handles grayscale output', async () => {
    librawMocks.open.mockResolvedValue(undefined)
    librawMocks.imageData.mockResolvedValue({
      width: 1,
      height: 1,
      colors: 1,
      bits: 8,
      dataSize: 1,
      data: new Uint8Array([42])
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createContext())
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
      callback(new Blob(['x'], { type: 'image/png' }))
    )

    await expect(decodeRawFile(new File(['x'], 'a.arw'))).resolves.toMatchObject({
      width: 1,
      height: 1
    })
  })

  it('rejects when decoding returns nothing', async () => {
    librawMocks.open.mockResolvedValue(undefined)
    librawMocks.imageData.mockResolvedValue(undefined)

    await expect(decodeRawFile(new File(['x'], 'a.arw'))).rejects.toThrow(/could not be decoded/)
    expect(librawMocks.dispose).toHaveBeenCalled()
  })

  it('rejects when no canvas context is available', async () => {
    librawMocks.open.mockResolvedValue(undefined)
    librawMocks.imageData.mockResolvedValue({
      width: 1,
      height: 1,
      colors: 3,
      bits: 8,
      dataSize: 3,
      data: new Uint8Array([1, 2, 3])
    })

    await expect(decodeRawFile(new File(['x'], 'a.arw'))).rejects.toThrow(/canvas/)
  })
})

describe('decodeRawFile denoise options', () => {
  it('passes the RAW denoise level to LibRaw', async () => {
    librawMocks.open.mockResolvedValue(undefined)
    librawMocks.imageData.mockResolvedValue({
      width: 1,
      height: 1,
      colors: 3,
      bits: 8,
      dataSize: 3,
      data: new Uint8Array([1, 2, 3])
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createContext())
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
      callback(new Blob(['x'], { type: 'image/png' }))
    )

    await decodeRawFile(new File(['x'], 'a.arw'), { denoise: 'strong' })

    expect(librawMocks.open).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      expect.objectContaining({ fbddNoiserd: 2 })
    )
  })
})
