/** 去背模型與執行設定：以 INT8 量化模型取代預設 FP16，模型大小 84.1 → 42.3 MB。 */
export const SEGMENTATION_CONFIG = {
  model: 'isnet_quint8',
  proxyToWorker: false,
  output: { format: 'image/png' }
} as const
