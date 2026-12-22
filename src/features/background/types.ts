import { DEFAULT_GALLERY_ID, isGalleryBackgroundId, type GalleryBackgroundId } from './gallery'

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
  galleryId?: GalleryBackgroundId
}

export const DEFAULT_BACKGROUND: BackgroundState = {
  mode: 'transparent',
  color: '#f4f4f5',
  gradientFrom: '#fda4af',
  gradientTo: '#fbbf24',
  gradientAngle: 135,
  blurAmount: 12,
  galleryId: DEFAULT_GALLERY_ID
}

/** 舊版草稿沒有新增欄位（例如 galleryId）時，以預設值補齊；未知 id 一律回退預設 preset */
export function normalizeBackground(
  background: Partial<BackgroundState> | undefined
): BackgroundState {
  const merged = { ...DEFAULT_BACKGROUND, ...background }
  return {
    ...merged,
    galleryId: isGalleryBackgroundId(merged.galleryId) ? merged.galleryId : DEFAULT_GALLERY_ID
  }
}
