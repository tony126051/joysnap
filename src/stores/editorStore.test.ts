import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import { DEFAULT_ADJUSTMENTS } from '@/features/adjustments/types'
import { DEFAULT_CUTOUT } from '@/features/cutout/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import { DEFAULT_EXPORT_SETTINGS } from '@/features/export/presets'
import { DEFAULT_MASK_BRUSH, DEFAULT_REDEYE_INTENSITY } from '@/features/masks/types'
import {
  useEditorStore,
  beginHistoryTransaction,
  endHistoryTransaction
} from './editorStore'

beforeEach(() => {
  useEditorStore.setState({
    source: null,
    crop: DEFAULT_CROP,
    cutout: DEFAULT_CUTOUT,
    background: DEFAULT_BACKGROUND,
    backgroundImage: null,
    localMasks: [],
    maskBrush: DEFAULT_MASK_BRUSH,
    exportSettings: DEFAULT_EXPORT_SETTINGS
  })
  useEditorStore.temporal.getState().clear()
})

describe('editorStore', () => {
  it('clamps scale and rotation to the allowed range', () => {
    const store = useEditorStore.getState()
    store.setScale(10)
    expect(useEditorStore.getState().crop.scale).toBe(3)

    store.setRotation(-90)
    expect(useEditorStore.getState().crop.rotation).toBe(-45)
  })

  it('toggles flips and rotates by quarter turns', () => {
    const store = useEditorStore.getState()
    store.flipH()
    store.flipV()
    store.rotateQuarter()

    expect(useEditorStore.getState().crop).toMatchObject({
      flipH: true,
      flipV: true,
      quarterTurns: 1
    })
  })

  it('supports undo and redo for crop changes', () => {
    const store = useEditorStore.getState()
    store.setAspect('4:5')
    store.flipH()

    expect(useEditorStore.getState().crop).toMatchObject({ aspect: '4:5', flipH: true })

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().crop).toMatchObject({ aspect: '4:5', flipH: false })

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().crop.aspect).toBe('1:1')

    useEditorStore.temporal.getState().redo()
    expect(useEditorStore.getState().crop.aspect).toBe('4:5')
  })

  it('resets the transform but keeps aspect and mask', () => {
    const store = useEditorStore.getState()
    store.setAspect('16:9')
    store.setMaskShape('circle')
    store.setScale(2)
    store.setOffset(0.1, 0.2)
    store.setRotation(10)
    store.resetCrop()

    expect(useEditorStore.getState().crop).toMatchObject({
      aspect: '16:9',
      maskShape: 'circle',
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      rotation: 0
    })
  })

  it('tracks mask edits in the undo history', () => {
    const store = useEditorStore.getState()
    const first = { dataUrl: 'data:image/png;base64,AAA', width: 10, height: 10 }
    const second = { dataUrl: 'data:image/png;base64,BBB', width: 10, height: 10 }
    store.setMask(first)
    store.setMask(second)

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().mask).toEqual(first)

    useEditorStore.temporal.getState().redo()
    expect(useEditorStore.getState().mask).toEqual(second)
  })

  it('tracks background and cutout settings in the undo history', () => {
    const store = useEditorStore.getState()
    store.setBackground({ color: '#ff0000' })
    store.setCutout({ feather: 10 })
    store.setCutout({ enabled: true })

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().cutout).toMatchObject({ enabled: false, feather: 10 })

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().cutout.feather).toBe(0)

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().background.color).toBe(DEFAULT_BACKGROUND.color)
  })

  it('treats a drag as a single undo step', () => {
    const store = useEditorStore.getState()
    beginHistoryTransaction()
    store.setScale(1.5)
    store.setScale(2)
    endHistoryTransaction()

    expect(useEditorStore.getState().crop.scale).toBe(2)
    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().crop.scale).toBe(1)
    useEditorStore.temporal.getState().redo()
    expect(useEditorStore.getState().crop.scale).toBe(2)
  })

  it('tracks local masks in the undo history', () => {
    const store = useEditorStore.getState()
    store.addMask('radial')

    expect(useEditorStore.getState().localMasks).toHaveLength(1)

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().localMasks).toHaveLength(0)
  })

  it('creates a brush mask sized to the crop aspect and tracks painting', () => {
    const store = useEditorStore.getState()
    store.setAspect('16:9')
    store.addMask('brush')

    const created = useEditorStore.getState().localMasks[0]
    if (created?.type !== 'brush') {
      throw new Error('expected a brush mask')
    }
    expect(created.geometry).toMatchObject({ width: 512, height: 288 })

    const painted = new Uint8Array(created.geometry.data.length)
    painted[0] = 255
    store.setMaskData(created.id, painted)

    const updated = useEditorStore.getState().localMasks[0]
    expect(updated?.type === 'brush' ? updated.geometry.data[0] : -1).toBe(255)

    useEditorStore.temporal.getState().undo()
    const undone = useEditorStore.getState().localMasks[0]
    expect(undone?.type === 'brush' ? undone.geometry.data[0] : -1).toBe(0)
  })

  it('creates a redeye mask sized to the crop aspect and tracks painting', () => {
    const store = useEditorStore.getState()
    store.setAspect('4:5')
    store.addMask('redeye')

    const created = useEditorStore.getState().localMasks[0]
    if (created?.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    expect(created.inverted).toBe(false)
    expect(created.redeyeIntensity).toBe(DEFAULT_REDEYE_INTENSITY)
    expect(created.geometry).toMatchObject({ width: 410, height: 512 })

    const painted = new Uint8Array(created.geometry.data.length)
    painted[0] = 255
    store.setMaskData(created.id, painted)

    const updated = useEditorStore.getState().localMasks[0]
    expect(updated?.type === 'redeye' ? updated.geometry.data[0] : -1).toBe(255)

    useEditorStore.temporal.getState().undo()
    const undone = useEditorStore.getState().localMasks[0]
    expect(undone?.type === 'redeye' ? undone.geometry.data[0] : -1).toBe(0)

    useEditorStore.temporal.getState().redo()
    const redone = useEditorStore.getState().localMasks[0]
    expect(redone?.type === 'redeye' ? redone.geometry.data[0] : -1).toBe(255)
  })

  it('clamps and tracks redeye intensity in the undo history', () => {
    const store = useEditorStore.getState()
    store.addMask('redeye')
    const created = useEditorStore.getState().localMasks[0]
    if (created?.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    const readIntensity = (): number => {
      const mask = useEditorStore.getState().localMasks[0]
      return mask?.type === 'redeye' ? mask.redeyeIntensity : -1
    }

    store.setRedeyeIntensity(created.id, 40)
    expect(readIntensity()).toBe(40)

    useEditorStore.temporal.getState().undo()
    expect(readIntensity()).toBe(100)

    useEditorStore.temporal.getState().redo()
    expect(readIntensity()).toBe(40)

    store.setRedeyeIntensity(created.id, 150)
    expect(readIntensity()).toBe(100)
    store.setRedeyeIntensity(created.id, -20)
    expect(readIntensity()).toBe(0)
  })
})

describe('applyAutoWhiteBalance', () => {
  beforeEach(() => {
    useEditorStore.setState({ adjustments: DEFAULT_ADJUSTMENTS })
    useEditorStore.temporal.getState().clear()
  })

  it('寫入 temperature 與 tint 且為單一 undo 步驟', () => {
    const store = useEditorStore.getState()
    store.applyAutoWhiteBalance(-20, 10)

    const state = useEditorStore.getState()
    expect(state.adjustments.temperature).toBe(-20)
    expect(state.adjustments.tint).toBe(10)

    // 可 undo（單一步驟回復）
    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().adjustments.temperature).toBe(0)
    expect(useEditorStore.getState().adjustments.tint).toBe(0)
  })
})
