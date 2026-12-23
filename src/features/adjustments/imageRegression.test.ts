import { describe, it } from 'vitest'
import { applyNoiseReduction } from '@/features/denoise/noiseReduction'
import { waveletDenoise } from '@/features/denoise/waveletDenoise'
import { applyLocalMasks } from '@/features/masks/apply'
import { createMask } from '@/features/masks/types'
import { assertImageMatchesGolden, createSyntheticPortrait } from '@/testing/imageRegression'
import { comicize } from './comic'
import { emboss } from './emboss'
import { halftone } from './halftone'
import { lineArtize } from './lineArt'
import { neon } from './neon'
import { oilPaint } from './oilPaint'
import { pixelate } from './pixelate'
import { guidedFilter } from './skinSmoothing'
import { applySkinTone } from './skinTone'
import { applyTone } from './tone'
import { DEFAULT_ADJUSTMENTS } from './types'
import { vintage } from './vintage'
import { watercolor } from './watercolor'
import { applyTint } from './whiteBalance'

function makePortrait(): ImageData {
  return createSyntheticPortrait(64, 64)
}

describe('image regression: photo effects', () => {
  it.each<[string, (img: ImageData) => ImageData]>([
    ['effect-comic', (img) => comicize(img, 80)],
    ['effect-lineart', (img) => lineArtize(img, 80)],
    ['effect-halftone', (img) => halftone(img, 80)],
    ['effect-vintage', (img) => vintage(img, 80)],
    ['effect-pixelate', (img) => pixelate(img, 60)],
    ['effect-emboss', (img) => emboss(img, 80)],
    ['effect-neon', (img) => neon(img, 80)],
    ['effect-oil-paint', (img) => oilPaint(img, 70)],
    ['effect-watercolor', (img) => watercolor(img, 70)]
  ])('matches golden for %s', (name, transform) => {
    const result = transform(makePortrait())
    assertImageMatchesGolden(name, result)
  })
})

describe('image regression: tone, color, skin & denoise', () => {
  it('matches golden for tone adjustments', () => {
    const result = applyTone(makePortrait(), {
      ...DEFAULT_ADJUSTMENTS,
      highlights: -30,
      shadows: 35,
      whites: 15,
      blacks: -15
    })
    assertImageMatchesGolden('tone-adjust', result)
  })

  it('matches golden for skin tone & white balance tint', () => {
    const img = applyTint(makePortrait(), 20)
    applySkinTone(img, 45)
    assertImageMatchesGolden('skin-and-tint', img)
  })

  it('matches golden for guided filter skin smoothing', () => {
    const result = guidedFilter(makePortrait(), 3, 0.02)
    assertImageMatchesGolden('skin-smoothing', result)
  })

  it('matches golden for spatial and wavelet denoise', () => {
    const spatial = applyNoiseReduction(makePortrait(), 60, 50)
    assertImageMatchesGolden('denoise-spatial', spatial)

    const wavelet = waveletDenoise(makePortrait(), 55)
    assertImageMatchesGolden('denoise-wavelet', wavelet)
  })

  it('matches golden for local radial and redeye masks', () => {
    const radial = createMask('radial', 'r1')
    if (radial.type === 'radial') {
      radial.geometry = { ...radial.geometry, cx: 0.5, cy: 0.42, rx: 0.25, ry: 0.3, feather: 0.3 }
      radial.adjustments = { ...radial.adjustments, exposure: 25, contrast: 15 }
    }

    const redeye = createMask('redeye', 're1')
    if (redeye.type === 'redeye') {
      redeye.geometry.data.fill(255)
      redeye.redeyeIntensity = 85
    }

    const result = applyLocalMasks(makePortrait(), [radial, redeye])
    assertImageMatchesGolden('local-masks-radial-redeye', result)
  })
})
