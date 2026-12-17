import { describe, expect, it } from 'vitest'
import {
  assertSupportedImage,
  extensionOf,
  isHeicMimeType,
  mimeTypeFromName,
  resolveImageMimeType
} from './imageFile'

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

describe('assertSupportedImage', () => {
  it('accepts a supported image', () => {
    expect(assertSupportedImage({ name: 'a.webp', type: 'image/webp', size: 1024 })).toBe(
      'image/webp'
    )
  })

  it('rejects an empty file', () => {
    expect(() => assertSupportedImage({ name: 'a.png', type: 'image/png', size: 0 })).toThrow(
      /檔案是空的/
    )
  })

  it('rejects files over the size limit', () => {
    expect(() =>
      assertSupportedImage({ name: 'a.jpg', type: 'image/jpeg', size: 26 * 1024 * 1024 })
    ).toThrow(/25MB/)
  })

  it('rejects unsupported types', () => {
    expect(() => assertSupportedImage({ name: 'a.gif', type: 'image/gif', size: 10 })).toThrow(
      /不支援這個檔案格式/
    )
  })
})
