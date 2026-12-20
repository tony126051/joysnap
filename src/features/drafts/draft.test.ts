import { describe, expect, it } from 'vitest'
import { DEFAULT_ADJUSTMENTS } from '@/features/adjustments/types'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import { DEFAULT_BRUSH, DEFAULT_CUTOUT } from '@/features/cutout/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import { DEFAULT_EXPORT_SETTINGS } from '@/features/export/presets'
import { DEFAULT_TEMPLATE } from '@/features/templates/types'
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
    cutout: DEFAULT_CUTOUT,
    background: DEFAULT_BACKGROUND,
    backgroundImage: null,
    brush: DEFAULT_BRUSH,
    adjustments: DEFAULT_ADJUSTMENTS,
    filterId: null,
    template: DEFAULT_TEMPLATE,
    exportSettings: DEFAULT_EXPORT_SETTINGS,
    ...overrides
  }
}

describe('serializeDraft', () => {
  it('returns null without a source', () => {
    expect(serializeDraft(createState({ source: null }))).toBeNull()
  })

  it('serializes the source and editor state', () => {
    const draft = serializeDraft(createState({ filterId: 'mono' }))
    expect(draft?.version).toBe(1)
    expect(draft?.source.name).toBe('portrait.jpg')
    expect(draft?.filterId).toBe('mono')
    expect(draft?.backgroundImageDataUrl).toBeNull()
  })

  it('sanitizes the cutout status based on the mask', () => {
    const loading = serializeDraft(
      createState({ cutout: { ...DEFAULT_CUTOUT, status: 'loading', progress: 0.5 } })
    )
    expect(loading?.cutout.status).toBe('idle')
    expect(loading?.cutout.progress).toBe(0)

    const withMask = serializeDraft(
      createState({
        mask: { dataUrl: 'data:image/png;base64,AAA', width: 10, height: 10 },
        cutout: { ...DEFAULT_CUTOUT, status: 'loading' }
      })
    )
    expect(withMask?.cutout.status).toBe('ready')
  })
})
