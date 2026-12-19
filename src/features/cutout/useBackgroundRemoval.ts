import { useCallback } from 'react'
import { useEditorStore } from '@/stores/editorStore'
import { SegmentationCancelledError, SegmentationWorkerError } from './errors'
import { createMaskFromCutout } from './mask'
import { prepareSegmentationSource } from './prepareSource'
import { runSegmentation, type SegmentationProgress } from './segmentationClient'
import type { CutoutErrorCode } from './types'

export function useBackgroundRemoval() {
  const source = useEditorStore((state) => state.source)
  const setCutout = useEditorStore((state) => state.setCutout)
  const setMask = useEditorStore((state) => state.setMask)
  const running = useEditorStore((state) => state.cutout.status === 'loading')

  const run = useCallback(async () => {
    if (!source || running) {
      return
    }
    setCutout({ status: 'loading', progress: 0, errorCode: null })
    try {
      const prepared = await prepareSegmentationSource(source.blob)
      const onProgress = ({ progress }: SegmentationProgress): void => {
        setCutout({ progress })
      }
      const runOnce = (): Promise<Blob> => runSegmentation(prepared, onProgress)
      const cutoutBlob = await runOnce().catch((error: unknown) => {
        // worker 崩潰時重試一次（worker 會重建，模型仍快取）
        if (error instanceof SegmentationWorkerError) {
          return runOnce()
        }
        throw error
      })
      const bitmap = await createImageBitmap(cutoutBlob)
      const mask = await createMaskFromCutout(bitmap)
      bitmap.close()
      setMask(mask)
      setCutout({ status: 'ready', enabled: true, progress: 1, errorCode: null })
    } catch (error) {
      console.warn('Background removal failed', error)
      if (error instanceof SegmentationCancelledError) {
        setCutout({ status: 'idle', progress: 0, errorCode: null })
      } else {
        const errorCode: CutoutErrorCode =
          error instanceof SegmentationWorkerError ? 'worker' : 'unknown'
        setCutout({ status: 'error', progress: 0, errorCode })
      }
    }
  }, [source, running, setCutout, setMask])

  return { run, running }
}
