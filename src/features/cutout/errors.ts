export class SegmentationCancelledError extends Error {
  constructor() {
    super('Segmentation cancelled')
    this.name = 'SegmentationCancelledError'
  }
}

export class SegmentationWorkerError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SegmentationWorkerError'
  }
}
