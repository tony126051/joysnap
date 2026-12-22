import { describe, expect, it } from 'vitest'
import { DEFAULT_GALLERY_ID, GALLERY_BACKGROUNDS, type GalleryBackgroundId } from './gallery'
import { DEFAULT_BACKGROUND, normalizeBackground, type BackgroundState } from './types'

describe('normalizeBackground', () => {
  it('returns the defaults when nothing is stored', () => {
    expect(normalizeBackground(undefined)).toEqual(DEFAULT_BACKGROUND)
    expect(DEFAULT_BACKGROUND.galleryId).toBe(DEFAULT_GALLERY_ID)
    expect(GALLERY_BACKGROUNDS.some((preset) => preset.id === DEFAULT_GALLERY_ID)).toBe(true)
  })

  it('fills galleryId with the default preset for legacy drafts', () => {
    // 舊 v7 草稿的 background 沒有 galleryId
    const legacy: Omit<BackgroundState, 'galleryId'> = {
      mode: 'gallery',
      color: '#ffffff',
      gradientFrom: '#fda4af',
      gradientTo: '#fbbf24',
      gradientAngle: 90,
      blurAmount: 8
    }
    const normalized = normalizeBackground(legacy)
    expect(normalized.galleryId).toBe(DEFAULT_GALLERY_ID)
    expect(normalized.mode).toBe('gallery')
    expect(normalized.color).toBe('#ffffff')
    expect(normalized.gradientAngle).toBe(90)
    expect(normalized.blurAmount).toBe(8)
  })

  it('keeps an existing galleryId', () => {
    const normalized = normalizeBackground({
      ...DEFAULT_BACKGROUND,
      mode: 'gallery',
      galleryId: 'confetti'
    })
    expect(normalized.galleryId).toBe('confetti')
  })

  it('falls back when galleryId is explicitly undefined', () => {
    const normalized = normalizeBackground({ ...DEFAULT_BACKGROUND, galleryId: undefined })
    expect(normalized.galleryId).toBe(DEFAULT_GALLERY_ID)
  })

  it('replaces an unknown galleryId with the default preset', () => {
    const normalized = normalizeBackground({
      ...DEFAULT_BACKGROUND,
      mode: 'gallery',
      galleryId: 'nope' as GalleryBackgroundId
    })
    expect(normalized.galleryId).toBe(DEFAULT_GALLERY_ID)
    expect(normalized.mode).toBe('gallery')
  })
})
