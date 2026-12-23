import { describe, expect, it } from 'vitest'
import type { Adjustments } from '@/features/adjustments/types'
import { DEFAULT_ADJUSTMENTS } from '@/features/adjustments/types'
import { DEFAULT_GALLERY_ID } from '@/features/background/gallery'
import { DEFAULT_BACKGROUND, type BackgroundState } from '@/features/background/types'
import { DEFAULT_BRUSH, DEFAULT_CUTOUT } from '@/features/cutout/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import { DEFAULT_EXPORT_SETTINGS } from '@/features/export/presets'
import {
  createMask,
  DEFAULT_REDEYE_INTENSITY,
  type LocalMask
} from '@/features/masks/types'
import {
  DRAFT_VERSION,
  normalizeAdjustments,
  normalizeDraft,
  serializeDraft,
  type DraftableState,
  type DraftRecord
} from './draft'

function createState(overrides: Partial<DraftableState> = {}): DraftableState {
  return {
    source: {
      name: 'portrait.jpg',
      mimeType: 'image/jpeg',
      blob: new Blob(['x'], { type: 'image/jpeg' }),
      bitmap: { width: 100, height: 100, close: () => {} } as unknown as ImageBitmap,
      width: 100,
      height: 100
    },
    crop: DEFAULT_CROP,
    mask: null,
    localMasks: [],
    cutout: DEFAULT_CUTOUT,
    background: DEFAULT_BACKGROUND,
    backgroundImage: null,
    brush: DEFAULT_BRUSH,
    adjustments: DEFAULT_ADJUSTMENTS,
    filterId: null,
    exportSettings: DEFAULT_EXPORT_SETTINGS,
    ...overrides
  }
}

describe('serializeDraft', () => {
  it('returns null without a source', () => {
    expect(serializeDraft(createState({ source: null }), 'draft-1', 'Draft')).toBeNull()
  })

  it('serializes the source and editor state', () => {
    const draft = serializeDraft(createState({ filterId: 'mono' }), 'draft-1', '我的大頭貼')
    expect(draft?.id).toBe('draft-1')
    expect(draft?.name).toBe('我的大頭貼')
    expect(draft?.version).toBe(7)
    expect(draft?.source.name).toBe('portrait.jpg')
    expect(draft?.filterId).toBe('mono')
    expect(draft?.backgroundImageDataUrl).toBeNull()
  })

  it('falls back to the source name when the draft name is blank', () => {
    expect(serializeDraft(createState(), 'draft-2', '   ')?.name).toBe('portrait.jpg')
  })

  it('round-trips the gallery background selection', () => {
    const draft = serializeDraft(
      createState({
        background: { ...DEFAULT_BACKGROUND, mode: 'gallery', galleryId: 'waves' }
      }),
      'draft-1',
      'Gallery'
    )
    expect(draft?.background.mode).toBe('gallery')
    expect(draft?.background.galleryId).toBe('waves')

    const restored = JSON.parse(JSON.stringify(draft)) as typeof draft
    expect(restored?.background.galleryId).toBe('waves')
  })

  it('sanitizes the cutout status based on the mask', () => {
    const loading = serializeDraft(
      createState({ cutout: { ...DEFAULT_CUTOUT, status: 'loading', progress: 0.5 } }),
      'draft-1',
      'Draft'
    )
    expect(loading?.cutout.status).toBe('idle')
    expect(loading?.cutout.progress).toBe(0)

    const withMask = serializeDraft(
      createState({
        mask: { dataUrl: 'data:image/png;base64,AAA', width: 10, height: 10 },
        cutout: { ...DEFAULT_CUTOUT, status: 'loading' }
      }),
      'draft-1',
      'Draft'
    )
    expect(withMask?.cutout.status).toBe('ready')
  })
})

function createRecord(): DraftRecord {
  const record = serializeDraft(createState(), 'draft-1', 'Draft')
  if (!record) {
    throw new Error('draft serialization failed')
  }
  return record
}

describe('normalizeDraft', () => {
  it('fills galleryId for a legacy record without one', () => {
    const record = createRecord()
    const legacyBackground: BackgroundState = {
      mode: 'gallery',
      color: record.background.color,
      gradientFrom: record.background.gradientFrom,
      gradientTo: record.background.gradientTo,
      gradientAngle: record.background.gradientAngle,
      blurAmount: record.background.blurAmount
    }
    expect('galleryId' in legacyBackground).toBe(false)

    const normalized = normalizeDraft({ ...record, background: legacyBackground })
    expect(normalized.background.galleryId).toBe(DEFAULT_GALLERY_ID)
    expect(normalized.background.mode).toBe('gallery')
    expect(normalized.id).toBe(record.id)
    expect(normalized.crop).toBe(record.crop)
    expect(normalized.exportSettings).toBe(record.exportSettings)
  })

  it('keeps an existing galleryId', () => {
    const record = createRecord()
    const normalized = normalizeDraft({
      ...record,
      background: { ...record.background, mode: 'gallery', galleryId: 'confetti' }
    })
    expect(normalized.background.galleryId).toBe('confetti')
    expect(normalized.background.mode).toBe('gallery')
  })

  it('round-trips a redeye mask raster through structuredClone', () => {
    const mask = createMask('redeye', 'redeye-1')
    if (mask.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    const painted: LocalMask = {
      ...mask,
      geometry: { width: 2, height: 1, data: Uint8Array.from([0, 200]) }
    }
    const record = serializeDraft(
      createState({ localMasks: [painted] }),
      'draft-1',
      'Redeye'
    )
    expect(record?.version).toBe(7)
    expect(record?.localMasks[0]?.type).toBe('redeye')

    const restored = structuredClone(record) as DraftRecord
    const restoredMask = restored.localMasks[0]
    if (restoredMask?.type !== 'redeye') {
      throw new Error('expected a redeye mask after cloning')
    }
    expect(Object.prototype.toString.call(restoredMask.geometry.data)).toBe('[object Uint8Array]')
    expect(Array.from(restoredMask.geometry.data)).toEqual([0, 200])
    expect(restoredMask.redeyeIntensity).toBe(DEFAULT_REDEYE_INTENSITY)
    expect(restoredMask.inverted).toBe(false)
  })

  it('fills redeyeIntensity for an older v7 record without changing the schema version', () => {
    // 草稿維持 v7：redeyeIntensity 是 additive 欄位，舊 v7 草稿即使沒有也要能讀
    const redeye = createMask('redeye', 'redeye-1')
    if (redeye.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    const legacyMask = {
      id: redeye.id,
      type: redeye.type,
      inverted: redeye.inverted,
      geometry: redeye.geometry,
      adjustments: redeye.adjustments
    }
    expect('redeyeIntensity' in legacyMask).toBe(false)

    const record = createRecord()
    const normalized = normalizeDraft({
      ...record,
      localMasks: [legacyMask as unknown as LocalMask]
    })

    expect(DRAFT_VERSION).toBe(7)
    expect(normalized.version).toBe(7)
    const normalizedMask = normalized.localMasks[0]
    if (normalizedMask?.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    expect(normalizedMask.redeyeIntensity).toBe(DEFAULT_REDEYE_INTENSITY)
    expect(Object.prototype.toString.call(normalizedMask.geometry.data)).toBe('[object Uint8Array]')
  })

  it('keeps an existing redeyeIntensity and leaves other masks untouched', () => {
    const redeye = createMask('redeye', 'redeye-1')
    const linear = createMask('linear', 'linear-1')
    if (redeye.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    const customized: LocalMask = { ...redeye, redeyeIntensity: 55 }
    const normalized = normalizeDraft({
      ...createRecord(),
      localMasks: [customized, linear]
    })

    const first = normalized.localMasks[0]
    expect(first?.type === 'redeye' ? first.redeyeIntensity : -1).toBe(55)
    expect(normalized.localMasks[1]).toBe(linear)
  })

  it('clamps redeyeIntensity and replaces non-finite values', () => {
    const redeye = createMask('redeye', 'redeye-1')
    if (redeye.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    const normalizeIntensity = (value: unknown): number => {
      const normalized = normalizeDraft({
        ...createRecord(),
        localMasks: [{ ...redeye, redeyeIntensity: value } as unknown as LocalMask]
      })
      const mask = normalized.localMasks[0]
      if (mask?.type !== 'redeye') {
        throw new Error('expected a redeye mask')
      }
      return mask.redeyeIntensity
    }

    expect(normalizeIntensity(150)).toBe(100)
    expect(normalizeIntensity(-20)).toBe(0)
    expect(normalizeIntensity(Number.NaN)).toBe(100)
    expect(normalizeIntensity(Number.POSITIVE_INFINITY)).toBe(100)
    expect(normalizeIntensity(42)).toBe(42)
  })
})

describe('normalizeAdjustments', () => {
  it('補齊缺欄位為 0 且皆為有限數', () => {
    const adjustments = { brightness: 10 } as unknown as Adjustments
    const normalized = normalizeAdjustments(adjustments)
    expect(normalized.tint).toBe(0)
    expect(normalized.skinTone).toBe(0)
    expect(Number.isFinite(normalized.temperature)).toBe(true)
    expect(Number.isFinite(normalized.brightness)).toBe(true)
  })

  it('非有限數（NaN/Infinity）補為 0', () => {
    const adjustments = {
      ...DEFAULT_ADJUSTMENTS,
      tint: Number.NaN,
      skinTone: Number.POSITIVE_INFINITY,
      temperature: Number.NEGATIVE_INFINITY
    } as unknown as Adjustments
    const normalized = normalizeAdjustments(adjustments)
    expect(normalized.tint).toBe(0)
    expect(normalized.skinTone).toBe(0)
    expect(normalized.temperature).toBe(0)
    expect(Number.isFinite(normalized.tint)).toBe(true)
    expect(Number.isFinite(normalized.skinTone)).toBe(true)
  })

  it('超出範圍 clamp 到允許區間', () => {
    const adjustments = {
      ...DEFAULT_ADJUSTMENTS,
      tint: -150,
      skinTone: 150,
      temperature: 200
    } as unknown as Adjustments
    const normalized = normalizeAdjustments(adjustments)
    expect(normalized.tint).toBe(-100)
    expect(normalized.skinTone).toBe(100)
    expect(normalized.temperature).toBe(100)
  })

  it('normalizeDraft 呼叫後舊 v7 草稿缺 tint/skinTone 變為 0，版本維持 7', () => {
    const record = createRecord()
    const legacy = {
      ...record,
      adjustments: { ...record.adjustments, tint: undefined as unknown as number }
    } as unknown as DraftRecord
    const normalized = normalizeDraft(legacy)
    expect(normalized.adjustments.tint).toBe(0)
    expect(normalized.adjustments.skinTone).toBe(0)
    expect(DRAFT_VERSION).toBe(7)
  })
})
