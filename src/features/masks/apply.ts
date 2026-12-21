import { clampByte } from '@/lib/math'
import type { LocalMask } from './types'

/** 正規化座標 (0..1) 的遮罩強度；主體遮罩使用像素 alpha */
export function maskAlphaAt(mask: LocalMask, x: number, y: number, pixelAlpha = 1): number {
  let alpha: number
  if (mask.type === 'linear') {
    const { x1, y1, x2, y2 } = mask.geometry
    const dx = x2 - x1
    const dy = y2 - y1
    const lengthSquared = dx * dx + dy * dy
    const progress = lengthSquared === 0 ? 1 : ((x - x1) * dx + (y - y1) * dy) / lengthSquared
    alpha = Math.min(1, Math.max(0, progress))
  } else if (mask.type === 'radial') {
    const { cx, cy, rx, ry, rotation, feather } = mask.geometry
    const radians = (-rotation * Math.PI) / 180
    const dx = x - cx
    const dy = y - cy
    const rotatedX = dx * Math.cos(radians) - dy * Math.sin(radians)
    const rotatedY = dx * Math.sin(radians) + dy * Math.cos(radians)
    const distance = Math.hypot(rotatedX / Math.max(0.001, rx), rotatedY / Math.max(0.001, ry))
    const inner = 1 - Math.min(1, Math.max(0, feather))
    alpha = distance <= inner ? 1 : distance >= 1 ? 0 : (1 - distance) / Math.max(0.001, 1 - inner)
  } else if (mask.type === 'brush') {
    const { width, height, data } = mask.geometry
    if (width <= 0 || height <= 0) {
      alpha = 0
    } else {
      const px = Math.min(width - 1, Math.max(0, Math.floor(x * width)))
      const py = Math.min(height - 1, Math.max(0, Math.floor(y * height)))
      alpha = (data[py * width + px] ?? 0) / 255
    }
  } else {
    alpha = pixelAlpha
  }

  return mask.inverted ? 1 - alpha : alpha
}

function hasAdjustments(mask: LocalMask): boolean {
  const { exposure, contrast, saturation, temperature } = mask.adjustments
  return exposure !== 0 || contrast !== 0 || saturation !== 0 || temperature !== 0
}

/** 依序把每個遮罩的局部調整套用到影像 */
export function applyLocalMasks(imageData: ImageData, masks: LocalMask[]): ImageData {
  if (masks.length === 0) {
    return imageData
  }

  const { width, height, data } = imageData

  for (const mask of masks) {
    if (!hasAdjustments(mask)) {
      continue
    }
    const { exposure, contrast, saturation, temperature } = mask.adjustments

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4
        const alpha = maskAlphaAt(
          mask,
          (x + 0.5) / width,
          (y + 0.5) / height,
          (data[offset + 3] ?? 0) / 255
        )
        if (alpha <= 0.002) {
          continue
        }

        const exposureFactor = 2 ** ((exposure / 100) * 1.5 * alpha)
        const contrastFactor = 1 + (contrast / 100) * alpha
        const saturationFactor = 1 + (saturation / 100) * alpha
        const warmth = (temperature / 100) * alpha * 32

        let red = (data[offset] ?? 0) * exposureFactor
        let green = (data[offset + 1] ?? 0) * exposureFactor
        let blue = (data[offset + 2] ?? 0) * exposureFactor

        red = (red - 128) * contrastFactor + 128
        green = (green - 128) * contrastFactor + 128
        blue = (blue - 128) * contrastFactor + 128

        const luminance = 0.299 * red + 0.587 * green + 0.114 * blue
        red = luminance + (red - luminance) * saturationFactor
        green = luminance + (green - luminance) * saturationFactor
        blue = luminance + (blue - luminance) * saturationFactor

        data[offset] = clampByte(red + warmth)
        data[offset + 1] = clampByte(green)
        data[offset + 2] = clampByte(blue - warmth)
      }
    }
  }

  return imageData
}
