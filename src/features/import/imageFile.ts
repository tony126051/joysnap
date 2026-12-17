export const MAX_FILE_BYTES = 25 * 1024 * 1024
export const MAX_IMAGE_DIMENSION = 4096

export type ImageLoadErrorCode =
  | 'EMPTY_FILE'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_TYPE'
  | 'DECODE_FAILED'
  | 'HEIC_DECODE_FAILED'
  | 'ENCODE_FAILED'

export class ImageLoadError extends Error {
  readonly code: ImageLoadErrorCode

  constructor(code: ImageLoadErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ImageLoadError'
    this.code = code
  }
}

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif'
}

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence'
])

const HEIC_MIME_TYPES = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence'
])

export interface LoadedImage {
  name: string
  mimeType: string
  blob: Blob
  bitmap: ImageBitmap
  width: number
  height: number
}

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase()
}

export function mimeTypeFromName(name: string): string | null {
  return MIME_BY_EXTENSION[extensionOf(name)] ?? null
}

export function isHeicMimeType(mimeType: string): boolean {
  return HEIC_MIME_TYPES.has(mimeType)
}

export function resolveImageMimeType(file: Pick<File, 'name' | 'type'>): string | null {
  if (SUPPORTED_MIME_TYPES.has(file.type)) {
    return file.type
  }
  return mimeTypeFromName(file.name)
}

export function assertSupportedImage(file: Pick<File, 'name' | 'type' | 'size'>): string {
  if (file.size <= 0) {
    throw new ImageLoadError('EMPTY_FILE', '檔案是空的，請選擇其他照片。')
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new ImageLoadError('FILE_TOO_LARGE', '檔案超過 25MB，請先壓縮後再匯入。')
  }
  const mimeType = resolveImageMimeType(file)
  if (!mimeType) {
    throw new ImageLoadError(
      'UNSUPPORTED_TYPE',
      '不支援這個檔案格式，請使用 JPG、PNG、WebP 或 HEIC。'
    )
  }
  return mimeType
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new ImageLoadError('ENCODE_FAILED', '影像編碼失敗，請再試一次。'))
        }
      },
      type,
      0.95
    )
  })
}

async function normalizeBitmap(
  source: ImageBitmap,
  sourceMimeType: string
): Promise<Omit<LoadedImage, 'name'>> {
  const scale = Math.min(
    1,
    MAX_IMAGE_DIMENSION / Math.max(source.width, source.height)
  )
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) {
    source.close()
    throw new ImageLoadError('ENCODE_FAILED', '無法建立影像畫布。')
  }

  context.drawImage(source, 0, 0, width, height)
  source.close()

  const mimeType = isHeicMimeType(sourceMimeType)
    ? 'image/png'
    : sourceMimeType === 'image/jpeg' || sourceMimeType === 'image/webp'
      ? sourceMimeType
      : 'image/png'

  const blob = await canvasToBlob(canvas, mimeType)
  const bitmap = await createImageBitmap(blob)
  return { mimeType, blob, bitmap, width, height }
}

export async function loadImageSource(file: File): Promise<LoadedImage> {
  const mimeType = assertSupportedImage(file)

  let decoded: ImageBitmap
  if (isHeicMimeType(mimeType)) {
    try {
      // heic-to 內含 libheif WASM，動態載入避免拖慢啟動；使用 csp 入口避免 new Function 被 CSP 阻擋
      const { heicTo } = await import('heic-to/csp')
      decoded = await heicTo({ blob: file, type: 'bitmap' })
    } catch (cause) {
      throw new ImageLoadError(
        'HEIC_DECODE_FAILED',
        '無法解碼 HEIC 照片，檔案可能損毀或不受支援。',
        { cause }
      )
    }
  } else {
    try {
      decoded = await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch (cause) {
      throw new ImageLoadError('DECODE_FAILED', '無法讀取照片，檔案可能損毀。', { cause })
    }
  }

  const normalized = await normalizeBitmap(decoded, mimeType)
  return {
    ...normalized,
    name: file.name || `貼上的圖片-${Date.now()}`
  }
}
