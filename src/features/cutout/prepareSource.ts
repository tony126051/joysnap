import { canvasToBlob, createCanvas } from '@/lib/canvas'

/** 去背模型固定以 1024×1024 推論；先縮至 1024px 避免多餘解碼／縮放成本 */
export const MAX_SEGMENTATION_INPUT = 1024

export async function prepareSegmentationSource(source: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(source)
  try {
    const maxDimension = Math.max(bitmap.width, bitmap.height)
    if (maxDimension <= MAX_SEGMENTATION_INPUT) {
      return source
    }
    const scale = MAX_SEGMENTATION_INPUT / maxDimension
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = createCanvas(width, height)
    const context = canvas.getContext('2d')
    if (!context) {
      return source
    }
    context.drawImage(bitmap, 0, 0, width, height)
    return await canvasToBlob(canvas, 'image/png')
  } finally {
    bitmap.close()
  }
}
