export type AspectRatio = '1:1' | '4:5' | '3:4' | '16:9'

export type MaskShape = 'square' | 'circle'

export interface CropState {
  aspect: AspectRatio
  scale: number
  offsetX: number
  offsetY: number
  rotation: number
  quarterTurns: number
  flipH: boolean
  flipV: boolean
  maskShape: MaskShape
}

export const ASPECT_VALUES: Record<AspectRatio, number> = {
  '1:1': 1,
  '4:5': 4 / 5,
  '3:4': 3 / 4,
  '16:9': 16 / 9
}

export const ASPECT_RATIOS: AspectRatio[] = ['1:1', '4:5', '3:4', '16:9']

export const MIN_SCALE = 0.5
export const MAX_SCALE = 3

export const DEFAULT_CROP: CropState = {
  aspect: '1:1',
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  quarterTurns: 0,
  flipH: false,
  flipV: false,
  maskShape: 'square'
}

export interface ImagePlacement {
  /** 影像中心在裁切框內的 x 座標 */
  x: number
  /** 影像中心在裁切框內的 y 座標 */
  y: number
  width: number
  height: number
  rotation: number
  scaleX: number
  scaleY: number
}

export interface PlacementInput {
  imageWidth: number
  imageHeight: number
  frameWidth: number
  frameHeight: number
  crop: CropState
}

/**
 * 將影像以 cover 方式填滿裁切框，再套用使用者的縮放、位移、旋轉與翻轉。
 * 位移以裁切框尺寸的比例儲存，因此預覽與不同解析度的匯出結果一致。
 */
export function computePlacement({
  imageWidth,
  imageHeight,
  frameWidth,
  frameHeight,
  crop
}: PlacementInput): ImagePlacement {
  // 以「旋轉後的外接框」計算 cover，避免 90°／斜角旋轉時露出空白角落
  const totalRotation = crop.quarterTurns * 90 + crop.rotation
  const radians = (totalRotation * Math.PI) / 180
  const cos = Math.abs(Math.cos(radians))
  const sin = Math.abs(Math.sin(radians))
  const rotatedWidth = imageWidth * cos + imageHeight * sin
  const rotatedHeight = imageWidth * sin + imageHeight * cos
  const coverScale =
    rotatedWidth > 0 && rotatedHeight > 0
      ? Math.max(frameWidth / rotatedWidth, frameHeight / rotatedHeight)
      : 1
  const scale = coverScale * crop.scale
  const width = imageWidth * scale
  const height = imageHeight * scale

  return {
    x: frameWidth / 2 + crop.offsetX * frameWidth,
    y: frameHeight / 2 + crop.offsetY * frameHeight,
    width,
    height,
    rotation: totalRotation,
    scaleX: crop.flipH ? -1 : 1,
    scaleY: crop.flipV ? -1 : 1
  }
}

export interface FrameSizeInput {
  containerWidth: number
  containerHeight: number
  aspect: AspectRatio
}

/** 在容器內找出指定比例的最大裁切框 */
export function computeFrameSize({ containerWidth, containerHeight, aspect }: FrameSizeInput): {
  width: number
  height: number
} {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return { width: 0, height: 0 }
  }
  const ratio = ASPECT_VALUES[aspect]
  if (containerWidth / containerHeight > ratio) {
    const height = Math.floor(containerHeight)
    return { width: Math.floor(height * ratio), height }
  }
  const width = Math.floor(containerWidth)
  return { width, height: Math.floor(width / ratio) }
}

/** 將目前裁切狀態繪製到輸出畫布（預覽與匯出共用同一套數學） */
export function drawCrop(
  context: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  crop: CropState,
  outputWidth: number,
  outputHeight: number
): void {
  const placement = computePlacement({
    imageWidth: bitmap.width,
    imageHeight: bitmap.height,
    frameWidth: outputWidth,
    frameHeight: outputHeight,
    crop
  })

  context.save()
  context.translate(placement.x, placement.y)
  context.rotate((placement.rotation * Math.PI) / 180)
  context.scale(placement.scaleX, placement.scaleY)
  context.drawImage(
    bitmap,
    -placement.width / 2,
    -placement.height / 2,
    placement.width,
    placement.height
  )
  context.restore()
}

/** 以 placement 的平移／旋轉／縮放繪製任意影像（裁切與遮罩共用） */
export function drawImageWithPlacement(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  placement: ImagePlacement
): void {
  context.save()
  context.translate(placement.x, placement.y)
  context.rotate((placement.rotation * Math.PI) / 180)
  context.scale(placement.scaleX, placement.scaleY)
  context.drawImage(
    image,
    -placement.width / 2,
    -placement.height / 2,
    placement.width,
    placement.height
  )
  context.restore()
}

/** 將裁切框座標反映射回原始影像像素座標（筆刷定位用） */
export function frameToImagePoint(
  point: { x: number; y: number },
  placement: ImagePlacement,
  imageWidth: number,
  imageHeight: number
): { x: number; y: number } {
  const radians = (-placement.rotation * Math.PI) / 180
  const dx = point.x - placement.x
  const dy = point.y - placement.y
  const rotatedX = dx * Math.cos(radians) - dy * Math.sin(radians)
  const rotatedY = dx * Math.sin(radians) + dy * Math.cos(radians)
  const localX = rotatedX / placement.scaleX
  const localY = rotatedY / placement.scaleY

  return {
    x: ((localX + placement.width / 2) / placement.width) * imageWidth,
    y: ((localY + placement.height / 2) / placement.height) * imageHeight
  }
}
