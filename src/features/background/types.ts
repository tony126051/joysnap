export type BackgroundMode =
  | 'original'
  | 'transparent'
  | 'solid'
  | 'gradient'
  | 'blur'
  | 'image'

export interface BackgroundState {
  mode: BackgroundMode
  color: string
  gradientFrom: string
  gradientTo: string
  gradientAngle: number
  blurAmount: number
  image: ImageBitmap | null
}

export const DEFAULT_BACKGROUND: BackgroundState = {
  mode: 'transparent',
  color: '#f4f4f5',
  gradientFrom: '#fda4af',
  gradientTo: '#fbbf24',
  gradientAngle: 135,
  blurAmount: 12,
  image: null
}
