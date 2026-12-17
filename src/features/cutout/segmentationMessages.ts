export interface SegmentationRunRequest {
  type: 'run'
  requestId: string
  source: Blob
}

export type SegmentationResponse =
  | { type: 'progress'; requestId: string; progress: number; label: string }
  | { type: 'done'; requestId: string; cutout: Blob }
  | { type: 'error'; requestId: string; message: string }
