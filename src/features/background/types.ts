import { GALLERY_BACKGROUNDS } from './gallery'

export type BackgroundMode =
  | 'original'
  | 'transparent'
  | 'solid'
  | 'gradient'
  | 'blur'
  | 'image'
  | 'gallery'

export interface BackgroundState {
  mode: BackgroundMode
  color: string
  gradientFrom: string
  gradientTo: string
  gradientAngle: number
  blurAmount: number
  galleryId?: string
}

export const DEFAULT_BACKGROUND: BackgroundState = {
  mode: 'transparent',
  color: '#f4f4f5',
  gradientFrom: '#fda4af',
  gradientTo: '#fbbf24',
  gradientAngle: 135,
  blurAmount: 12,
  galleryId: GALLERY_BACKGROUNDS[0].id
}

/** 舊版草稿沒有新增欄位（例如 galleryId）時，以預設值補齊 */
export function normalizeBackground(background: Partial<BackgroundState> | undefined): BackgroundState {
  const merged = { ...DEFAULT_BACKGROUND, ...background }
  return {
    ...merged,
    galleryId: merged.galleryId ?? DEFAULT_BACKGROUND.galleryId
  }
}
