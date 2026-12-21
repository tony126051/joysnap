import { afterEach, describe, expect, it, vi } from 'vitest'
import { heicTo } from 'heic-to/csp'
import {
  extensionOf,
  isHeicMimeType,
  loadImageSource,
  mimeTypeFromName,
  resolveImageMimeType,
  validateImageFile
} from './imageFile'
import { decodeRawFile } from './rawFile'

vi.mock('heic-to/csp', () => ({ heicTo: vi.fn() }))
vi.mock('./rawFile', () => ({ decodeRawFile: vi.fn() }))

function createContext(): CanvasRenderingContext2D {
  return { drawImage: vi.fn() } as unknown as CanvasRenderingContext2D
}

function setUpCanvas(): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createContext())
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
    callback(new Blob(['x'], { type: 'image/png' }))
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('extensionOf', () => {
  it('returns the lowercase extension', () => {
    expect(extensionOf('IMG_0001.HEIC')).toBe('heic')
    expect(extensionOf('no-extension')).toBe('')
  })
})

describe('mimeTypeFromName', () => {
  it('maps supported extensions', () => {
    expect(mimeTypeFromName('a.jpg')).toBe('image/jpeg')
    expect(mimeTypeFromName('a.jpeg')).toBe('image/jpeg')
    expect(mimeTypeFromName('a.png')).toBe('image/png')
    expect(mimeTypeFromName('a.webp')).toBe('image/webp')
    expect(mimeTypeFromName('a.heic')).toBe('image/heic')
    expect(mimeTypeFromName('a.heif')).toBe('image/heif')
  })

  it('returns null for unknown extensions', () => {
    expect(mimeTypeFromName('a.gif')).toBeNull()
    expect(mimeTypeFromName('a.txt')).toBeNull()
  })
})

describe('resolveImageMimeType', () => {
  it('prefers a supported MIME type', () => {
    expect(resolveImageMimeType({ name: 'a.bin', type: 'image/webp' })).toBe('image/webp')
  })

  it('falls back to the file extension when the MIME type is empty', () => {
    expect(resolveImageMimeType({ name: 'IMG_0001.HEIC', type: '' })).toBe('image/heic')
  })

  it('rejects unsupported files', () => {
    expect(resolveImageMimeType({ name: 'a.gif', type: 'image/gif' })).toBeNull()
  })
})

describe('isHeicMimeType', () => {
  it('recognizes HEIC and HEIF', () => {
    expect(isHeicMimeType('image/heic')).toBe(true)
    expect(isHeicMimeType('image/heif')).toBe(true)
    expect(isHeicMimeType('image/jpeg')).toBe(false)
  })
})

describe('validateImageFile', () => {
  it('accepts a supported image', () => {
    expect(validateImageFile({ name: 'a.webp', type: 'image/webp', size: 1024 })).toBe('image/webp')
  })

  it('rejects an empty file', () => {
    expect(() => validateImageFile({ name: 'a.png', type: 'image/png', size: 0 })).toThrow(
      /檔案是空的/
    )
  })

  it('rejects files over the size limit', () => {
    expect(() =>
      validateImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 26 * 1024 * 1024 })
    ).toThrow(/檔案過大/)
  })

  it('rejects unsupported types', () => {
    expect(() => validateImageFile({ name: 'a.gif', type: 'image/gif', size: 10 })).toThrow(
      /不支援這個檔案格式/
    )
  })
})

describe('loadImageSource', () => {
  it('loads and normalizes a JPEG', async () => {
    const bitmap = { width: 100, height: 50, close: vi.fn() }
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => bitmap as unknown as ImageBitmap)
    )
    setUpCanvas()

    const loaded = await loadImageSource(new File(['data'], 'portrait.jpg', { type: 'image/jpeg' }))

    expect(loaded).toMatchObject({
      name: 'portrait.jpg',
      mimeType: 'image/jpeg',
      width: 100,
      height: 50
    })
  })

  it('downscales images larger than 4096px', async () => {
    const bitmap = { width: 5000, height: 1000, close: vi.fn() }
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => bitmap as unknown as ImageBitmap)
    )
    setUpCanvas()

    const loaded = await loadImageSource(new File(['data'], 'big.jpg', { type: 'image/jpeg' }))

    expect(loaded.width).toBe(4096)
    expect(loaded.height).toBe(819)
  })

  it('decodes HEIC through heic-to and outputs PNG', async () => {
    const bitmap = { width: 80, height: 60, close: vi.fn() }
    vi.mocked(heicTo).mockResolvedValueOnce(bitmap as never)
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => bitmap as unknown as ImageBitmap)
    )
    setUpCanvas()

    const loaded = await loadImageSource(new File(['data'], 'IMG_0001.HEIC', { type: '' }))

    expect(heicTo).toHaveBeenCalled()
    expect(loaded.mimeType).toBe('image/png')
  })

  it('rejects when HEIC decoding fails', async () => {
    vi.mocked(heicTo).mockRejectedValueOnce(new Error('boom'))

    await expect(
      loadImageSource(new File(['data'], 'a.heic', { type: 'image/heic' }))
    ).rejects.toMatchObject({ code: 'HEIC_DECODE_FAILED' })
  })

  it('rejects when the image cannot be decoded', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => {
        throw new Error('bad image')
      })
    )

    await expect(
      loadImageSource(new File(['data'], 'a.jpg', { type: 'image/jpeg' }))
    ).rejects.toMatchObject({ code: 'DECODE_FAILED' })
  })
})

describe('RAW files', () => {
  it('allows larger RAW files', () => {
    expect(validateImageFile({ name: 'a.arw', type: '', size: 31 * 1024 * 1024 })).toBe(
      'image/x-sony-arw'
    )
  })

  it('decodes RAW files through the RAW decoder', async () => {
    const bitmap = { width: 100, height: 50, close: vi.fn() }
    vi.mocked(decodeRawFile).mockResolvedValueOnce({
      blob: new Blob(['x'], { type: 'image/png' }),
      width: 100,
      height: 50
    })
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => bitmap as unknown as ImageBitmap)
    )
    setUpCanvas()

    const file = new File(['data'], 'IMG_0001.ARW')
    const loaded = await loadImageSource(file, { rawDenoise: 'strong' })

    expect(decodeRawFile).toHaveBeenCalledWith(file, { denoise: 'strong' })
    expect(loaded.mimeType).toBe('image/png')
  })

  it('wraps RAW decoder failures in an ImageLoadError', async () => {
    vi.mocked(decodeRawFile).mockRejectedValueOnce(new Error('bad raw'))

    await expect(loadImageSource(new File(['data'], 'a.arw'))).rejects.toMatchObject({
      code: 'RAW_DECODE_FAILED'
    })
  })
})
