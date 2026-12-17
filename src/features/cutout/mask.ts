import { createCanvas } from '@/lib/canvas'
import { MAX_MASK_SIZE, type BrushMode, type MaskSnapshot } from './types'

export interface Point {
  x: number
  y: number
}

/** 將模型輸出的前景 alpha 轉為不透明灰階遮罩（白色 = 保留） */
export async function createMaskFromCutout(cutout: ImageBitmap): Promise<MaskSnapshot> {
  const scale = Math.min(1, MAX_MASK_SIZE / Math.max(cutout.width, cutout.height))
  const width = Math.max(1, Math.round(cutout.width * scale))
  const height = Math.max(1, Math.round(cutout.height * scale))

  const canvas = createCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('無法建立遮罩畫布')
  }

  context.drawImage(cutout, 0, 0, width, height)
  const imageData = context.getImageData(0, 0, width, height)
  const data = imageData.data
  // 保留 alpha 作為遮罩值（destination-in 只看 alpha），RGB 固定白色
  for (let index = 0; index < data.length; index += 4) {
    data[index] = 255
    data[index + 1] = 255
    data[index + 2] = 255
  }
  context.putImageData(imageData, 0, 0)

  return { dataUrl: canvas.toDataURL('image/png'), width, height }
}

export function loadImageElement(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('無法載入遮罩'))
    image.src = source
  })
}

export async function loadMaskCanvas(mask: MaskSnapshot): Promise<HTMLCanvasElement> {
  const image = await loadImageElement(mask.dataUrl)
  const canvas = createCanvas(mask.width, mask.height)
  canvas.getContext('2d')?.drawImage(image, 0, 0, mask.width, mask.height)
  return canvas
}

/** 羽化（模糊）與邊緣位移（調整 alpha 門檻） */
export function processMask(
  base: HTMLCanvasElement,
  feather: number,
  edgeShift: number
): HTMLCanvasElement {
  const canvas = createCanvas(base.width, base.height)
  const context = canvas.getContext('2d')
  if (!context) {
    return canvas
  }

  const maxDimension = Math.max(base.width, base.height)
  if (feather > 0) {
    context.filter = `blur(${((feather / 50) * maxDimension * 0.025).toFixed(2)}px)`
  }
  context.drawImage(base, 0, 0)
  context.filter = 'none'

  if (edgeShift !== 0) {
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const threshold = 128 - edgeShift * 4
    for (let index = 0; index < data.length; index += 4) {
      const value = data[index + 3] ?? 0
      data[index + 3] = Math.min(255, Math.max(0, (value - threshold) * 2 + 128))
    }
    context.putImageData(imageData, 0, 0)
  }

  return canvas
}

export function paintBrushDot(
  context: CanvasRenderingContext2D,
  point: Point,
  radius: number,
  hardness: number,
  mode: Exclude<BrushMode, 'off'>
): void {
  const innerRadius = Math.max(0, Math.min(1, hardness)) * radius
  const gradient = context.createRadialGradient(
    point.x,
    point.y,
    innerRadius,
    point.x,
    point.y,
    Math.max(radius, 0.5)
  )
  const color = '255,255,255'
  gradient.addColorStop(0, `rgba(${color},1)`)
  gradient.addColorStop(1, `rgba(${color},0)`)
  context.save()
  context.globalCompositeOperation = mode === 'restore' ? 'source-over' : 'destination-out'
  context.fillStyle = gradient
  context.beginPath()
  context.arc(point.x, point.y, Math.max(radius, 0.5), 0, Math.PI * 2)
  context.fill()
  context.restore()
}

export function paintBrushStroke(
  context: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  radius: number,
  hardness: number,
  mode: Exclude<BrushMode, 'off'>
): void {
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  const step = Math.max(1, radius * 0.4)
  const steps = Math.max(1, Math.ceil(distance / step))
  for (let index = 1; index <= steps; index += 1) {
    paintBrushDot(
      context,
      {
        x: from.x + ((to.x - from.x) * index) / steps,
        y: from.y + ((to.y - from.y) * index) / steps
      },
      radius,
      hardness,
      mode
    )
  }
}
