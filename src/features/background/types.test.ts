import { describe, expect, it } from 'vitest'
import { GALLERY_BACKGROUNDS } from './gallery'
import { DEFAULT_BACKGROUND, normalizeBackground, type BackgroundState } from './types'

describe('normalizeBackground', () => {
  it('returns the defaults when nothing is stored', () => {
    expect(normalizeBackground(undefined)).toEqual(DEFAULT_BACKGROUND)
  })

  it('fills galleryId with the first preset for legacy drafts', () => {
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
    expect(normalized.galleryId).toBe(GALLERY_BACKGROUNDS[0].id)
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
    expect(normalized.galleryId).toBe(GALLERY_BACKGROUNDS[0].id)
  })
})
