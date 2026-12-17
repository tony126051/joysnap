import {
  type SegmentationResponse,
  type SegmentationRunRequest
} from './segmentationMessages'

export interface SegmentationProgress {
  progress: number
  label: string
}

export interface SegmentationProvider {
  run: (source: Blob, onProgress: (update: SegmentationProgress) => void) => Promise<Blob>
}

let worker: Worker | null = null
const pendingRejections = new Map<string, (error: Error) => void>()

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('../../workers/segmentation.worker.ts', import.meta.url), {
      type: 'module'
    })
  }
  return worker
}

/** 取消進行中的去背：終止 worker（下次使用會重新載入快取的模型） */
export function cancelSegmentation(): void {
  if (worker) {
    worker.terminate()
    worker = null
  }
  for (const reject of pendingRejections.values()) {
    reject(new Error('已取消去背'))
  }
  pendingRejections.clear()
}

export function runSegmentation(
  source: Blob,
  onProgress: (update: SegmentationProgress) => void
): Promise<Blob> {
  const instance = getWorker()
  const requestId = crypto.randomUUID()

  return new Promise((resolve, reject) => {
    function cleanup(): void {
      instance.removeEventListener('message', handleMessage)
      instance.removeEventListener('error', handleError)
      pendingRejections.delete(requestId)
    }

    function handleError(event: ErrorEvent): void {
      worker?.terminate()
      worker = null
      const message = event.message || '去背 worker 發生錯誤'
      for (const rejectPending of pendingRejections.values()) {
        rejectPending(new Error(message))
      }
      pendingRejections.clear()
    }

    function handleMessage(event: MessageEvent<SegmentationResponse>): void {
      const message = event.data
      if (!message || message.requestId !== requestId) {
        return
      }
      if (message.type === 'progress') {
        onProgress({ progress: message.progress, label: message.label })
      } else if (message.type === 'done') {
        cleanup()
        resolve(message.cutout)
      } else {
        cleanup()
        reject(new Error(message.message))
      }
    }

    instance.addEventListener('message', handleMessage)
    instance.addEventListener('error', handleError)
    pendingRejections.set(requestId, reject)
    const request: SegmentationRunRequest = { type: 'run', requestId, source }
    instance.postMessage(request)
  })
}

export const imglySegmentationProvider: SegmentationProvider = {
  run: runSegmentation
}
