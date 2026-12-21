export const IMAGE_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
  'arw',
  'cr2',
  'nef',
  'dng',
  'raf',
  'rw2',
  'orf'
] as const

export const RAW_EXTENSIONS = ['arw', 'cr2', 'nef', 'dng', 'raf', 'rw2', 'orf'] as const

export const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  arw: 'image/x-sony-arw',
  cr2: 'image/x-canon-cr2',
  nef: 'image/x-nikon-nef',
  dng: 'image/x-adobe-dng',
  raf: 'image/x-fuji-raf',
  rw2: 'image/x-panasonic-rw2',
  orf: 'image/x-olympus-orf'
}

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase()
}

export function isRawFileName(name: string): boolean {
  return (RAW_EXTENSIONS as readonly string[]).includes(extensionOf(name))
}

export const RAW_MIME_TYPES: ReadonlySet<string> = new Set(
  RAW_EXTENSIONS.map((extension) => MIME_BY_EXTENSION[extension]!)
)

export function isRawMimeType(mimeType: string): boolean {
  return RAW_MIME_TYPES.has(mimeType)
}

export function mimeTypeFromFileName(name: string): string {
  return MIME_BY_EXTENSION[extensionOf(name)] ?? 'application/octet-stream'
}
