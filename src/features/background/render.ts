import { applyAdjustments } from '@/features/adjustments/render'
import type { Adjustments } from '@/features/adjustments/types'
import { computePlacement, drawCrop, type CropState } from '@/features/editor/transform'
import type { LoadedImage } from '@/features/import/imageFile'
import { createCanvas } from '@/lib/canvas'
import type { BackgroundState } from './types'

export interface BackgroundRenderInput {
  source: LoadedImage
  crop: CropState
  background: BackgroundState
  cutoutEnabled: boolean
  width: number
  height: number
}

export interface ForegroundRenderInput {
  source: LoadedImage
  crop: CropState
  mask: HTMLCanvasElement | null
  cutoutEnabled: boolean
  adjustments: Adjustments
  width: number
  height: number
}

type DrawableImage = ImageBitmap | HTMLImageElement | HTMLCanvasElement

export function drawMaskWithPlacement(
  context: CanvasRenderingContext2D,
  mask: CanvasImageSource,
  maskWidth: number,
  maskHeight: number,
  crop: CropState,
  frameWidth: number,
  frameHeight: number
): void {
  const placement = computePlacement({
    imageWidth: maskWidth,
    imageHeight: maskHeight,
    frameWidth,
    frameHeight,
    crop
  })
  context.save()
  context.translate(placement.x, placement.y)
  context.rotate((placement.rotation * Math.PI) / 180)
  context.scale(placement.scaleX, placement.scaleY)
  context.drawImage(
    mask,
    -placement.width / 2,
    -placement.height / 2,
    placement.width,
    placement.height
  )
  context.restore()
}

function createGradient(
  context: CanvasRenderingContext2D,
  background: BackgroundState,
  width: number,
  height: number
): CanvasGradient {
  const angle = (background.gradientAngle * Math.PI) / 180
  const centerX = width / 2
  const centerY = height / 2
  const length = Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle))
  const dx = (Math.cos(angle) * length) / 2
  const dy = (Math.sin(angle) * length) / 2
  const gradient = context.createLinearGradient(
    centerX - dx,
    centerY - dy,
    centerX + dx,
    centerY + dy
  )
  gradient.addColorStop(0, background.gradientFrom)
  gradient.addColorStop(1, background.gradientTo)
  return gradient
}

function drawCoverImage(
  context: CanvasRenderingContext2D,
  image: DrawableImage,
  width: number,
  height: number
): void {
  const scale = Math.max(width / image.width, height / image.height)
  const drawWidth = image.width * scale
  const drawHeight = image.height * scale
  context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
}

export function drawBackground(
  context: CanvasRenderingContext2D,
  { source, crop, background, cutoutEnabled, width, height }: BackgroundRenderInput
): void {
  if (!cutoutEnabled || background.mode === 'original') {
    drawCrop(context, source.bitmap, crop, width, height)
    return
  }

  switch (background.mode) {
    case 'transparent':
      break
    case 'solid':
      context.fillStyle = background.color
      context.fillRect(0, 0, width, height)
      break
    case 'gradient':
      context.fillStyle = createGradient(context, background, width, height)
      context.fillRect(0, 0, width, height)
      break
    case 'blur': {
      const scale = width / 800
      context.save()
      context.filter = `blur(${Math.max(0, background.blurAmount * scale).toFixed(2)}px)`
      drawCrop(context, source.bitmap, crop, width, height)
      context.restore()
      break
    }
    case 'image':
      if (background.image) {
        drawCoverImage(context, background.image, width, height)
      } else {
        drawCrop(context, source.bitmap, crop, width, height)
      }
      break
  }
}

export function drawForeground(
  context: CanvasRenderingContext2D,
  { source, crop, mask, cutoutEnabled, adjustments, width, height }: ForegroundRenderInput
): void {
  const foreground = createCanvas(width, height)
  const foregroundContext = foreground.getContext('2d')
  if (!foregroundContext) {
    return
  }

  drawCrop(foregroundContext, source.bitmap, crop, width, height)
  applyAdjustments(foreground, adjustments)

  if (cutoutEnabled && mask) {
    foregroundContext.globalCompositeOperation = 'destination-in'
    drawMaskWithPlacement(
      foregroundContext,
      mask,
      mask.width,
      mask.height,
      crop,
      width,
      height
    )
    foregroundContext.globalCompositeOperation = 'source-over'
  }

  context.drawImage(foreground, 0, 0)
}
