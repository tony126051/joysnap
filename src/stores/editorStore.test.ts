import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import { DEFAULT_CUTOUT } from '@/features/cutout/types'
import { DEFAULT_CROP } from '@/features/editor/transform'
import { DEFAULT_EXPORT_SETTINGS } from '@/features/export/presets'
import { DEFAULT_TEMPLATE } from '@/features/templates/types'
import { useEditorStore, beginHistoryTransaction, endHistoryTransaction } from './editorStore'

beforeEach(() => {
  useEditorStore.setState({
    source: null,
    crop: DEFAULT_CROP,
    cutout: DEFAULT_CUTOUT,
    background: DEFAULT_BACKGROUND,
    backgroundImage: null,
    template: DEFAULT_TEMPLATE,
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

  it('tracks template changes in the undo history', () => {
    const store = useEditorStore.getState()
    store.setTemplate({ id: 'burst', text: 'Hi' })

    expect(useEditorStore.getState().template).toEqual({ id: 'burst', text: 'Hi' })

    useEditorStore.temporal.getState().undo()
    expect(useEditorStore.getState().template.id).toBe('none')
  })
})
