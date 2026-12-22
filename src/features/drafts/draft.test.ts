import { describe, expect, it } from 'vitest'
import { DEFAULT_ADJUSTMENTS } from '@/features/adjustments/types'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import { DEFAULT_BRUSH, DEFAULT_CUTOUT } from '@/features/cutout/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import { DEFAULT_EXPORT_SETTINGS } from '@/features/export/presets'
import { serializeDraft, type DraftableState } from './draft'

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
