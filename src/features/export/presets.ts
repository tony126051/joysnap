export type ExportFormat = 'png' | 'jpeg' | 'webp'

export interface ExportSettings {
  presetId: string
  width: number
  height: number
  format: ExportFormat
  quality: number
  circular: boolean
}

export interface ExportPreset {
  id: string
  width: number
  height: number
}

export const EXPORT_PRESETS: ExportPreset[] = [
  { id: 'social', width: 800, height: 800 },
  { id: 'resume', width: 400, height: 400 },
  { id: 'hires', width: 2048, height: 2048 },
  { id: 'idPhoto', width: 413, height: 531 }
]

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  presetId: 'social',
  width: 800,
  height: 800,
  format: 'png',
  quality: 0.9,
  circular: false
}

export const MIME_BY_FORMAT: Record<ExportFormat, 'image/png' | 'image/jpeg' | 'image/webp'> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp'
}

export const EXTENSION_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp'
}
