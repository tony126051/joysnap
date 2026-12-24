import {
  type SegmentationResponse,
  type SegmentationRunRequest
} from '../features/cutout/segmentationMessages'
import { SEGMENTATION_CONFIG } from '../features/cutout/segmentationConfig'

// Web Worker 內的 self 型別與 DOM 的 Window 不同，這裡只宣告用到的部分
interface WorkerScope {
  onmessage: ((event: MessageEvent<SegmentationRunRequest>) => void) | null
  postMessage: (message: SegmentationResponse) => void
}

const scope = self as unknown as WorkerScope

scope.onmessage = (event) => {
  const request = event.data
  if (request?.type !== 'run') {
    return
  }
  void handleRun(request)
}

async function handleRun(request: SegmentationRunRequest): Promise<void> {
  try {
    // 動態載入：模型與程式碼只在第一次去背時載入
    const { removeBackground } = await import('@imgly/background-removal')
    const cutout = await removeBackground(request.source, {
      ...SEGMENTATION_CONFIG,
      progress: (label, current, total) => {
        scope.postMessage({
          type: 'progress',
          requestId: request.requestId,
          progress: total > 0 ? Math.min(1, current / total) : 0,
          label
        })
      }
    })
    scope.postMessage({ type: 'done', requestId: request.requestId, cutout })
  } catch (error) {
    scope.postMessage({
      type: 'error',
      requestId: request.requestId,
      message: error instanceof Error ? error.message : 'Background removal failed'
    })
  }
}
