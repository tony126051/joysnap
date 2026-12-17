import { useCallback } from 'react'
import { useEditorStore } from '@/stores/editorStore'
import { createMaskFromCutout } from './mask'
import { prepareSegmentationSource } from './prepareSource'
import { runSegmentation } from './segmentationClient'

export function useBackgroundRemoval() {
  const source = useEditorStore((state) => state.source)
  const setCutout = useEditorStore((state) => state.setCutout)
  const setMask = useEditorStore((state) => state.setMask)
  const running = useEditorStore((state) => state.cutout.status === 'loading')

  const run = useCallback(async () => {
    if (!source || running) {
      return
    }
    setCutout({ status: 'loading', progress: 0, error: null })
    try {
      const prepared = await prepareSegmentationSource(source.blob)
      const cutoutBlob = await runSegmentation(prepared, ({ progress }) => {
        setCutout({ progress })
      })
      const bitmap = await createImageBitmap(cutoutBlob)
      const mask = await createMaskFromCutout(bitmap)
      bitmap.close()
      setMask(mask)
      setCutout({ status: 'ready', enabled: true, progress: 1, error: null })
    } catch (error) {
      const message = error instanceof Error ? error.message : '去背失敗，請再試一次。'
      if (message === '已取消去背') {
        setCutout({ status: 'idle', progress: 0, error: null })
      } else {
        setCutout({ status: 'error', progress: 0, error: message })
      }
    }
  }, [source, running, setCutout, setMask])

  return { run, running }
}
