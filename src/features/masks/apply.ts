import { clamp, clampByte } from '@/lib/math'
import { DEFAULT_REDEYE_INTENSITY, type LocalMask } from './types'

type RedeyeMask = Extract<LocalMask, { type: 'redeye' }>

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
  } else if (mask.type === 'brush' || mask.type === 'redeye') {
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

  // 紅眼遮罩是「修正區域」，不支援反轉
  if (mask.type === 'redeye') {
    return alpha
  }
  return mask.inverted ? 1 - alpha : alpha
}

/** 紅眼判定：高紅且紅遠超綠／藍（避免碰到膚色與一般暖色） */
export function isRedDominant(r: number, g: number, b: number): boolean {
  const maxGreenBlue = Math.max(g, b)
  return r > 90 && r > 1.8 * maxGreenBlue && r - maxGreenBlue > 60
}

/**
 * 在遮罩範圍內降低紅主導像素的紅色；每次由來源像素重算，為非破壞性處理。
 *
 * 多個紅眼遮罩重疊時就地套用：只改 R，G／B 與 target=(g+b)/2 不變，
 * 等效強度為 1-(1-s1)(1-s2)，R 單調趨近 target 且不會過衝；
 * 與既有 adjustment 遮罩「依陣列順序就地套用」的語義一致。
 */
export function applyRedeye(imageData: ImageData, mask: RedeyeMask): ImageData {
  const { width, height, data } = imageData
  const rawIntensity = mask.redeyeIntensity ?? DEFAULT_REDEYE_INTENSITY
  const intensity = Number.isFinite(rawIntensity) ? rawIntensity : DEFAULT_REDEYE_INTENSITY
  const strength = clamp(intensity / 100, 0, 1)
  if (strength <= 0) {
    return imageData
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const alpha = maskAlphaAt(
        mask,
        (x + 0.5) / width,
        (y + 0.5) / height,
        (data[offset + 3] ?? 0) / 255
      )
      const s = strength * alpha
      if (s <= 0) {
        continue
      }

      const red = data[offset] ?? 0
      const green = data[offset + 1] ?? 0
      const blue = data[offset + 2] ?? 0
      if (!isRedDominant(red, green, blue)) {
        continue
      }

      const target = (green + blue) / 2
      data[offset] = clampByte(red - (red - target) * s)
    }
  }

  return imageData
}

function hasAdjustments(mask: LocalMask): boolean {
  const { exposure, contrast, saturation, temperature } = mask.adjustments
  return exposure !== 0 || contrast !== 0 || saturation !== 0 || temperature !== 0
}

/** 依序把每個遮罩的局部調整套用到影像：先做紅眼去除，再套其他調整遮罩 */
export function applyLocalMasks(imageData: ImageData, masks: LocalMask[]): ImageData {
  if (masks.length === 0) {
    return imageData
  }

  // 紅眼遮罩依陣列順序就地疊加：只降 R、G／B 與 target 不變，
  // 等效強度 1-(1-s1)(1-s2) 單調趨近 target 且不會過衝（與 adjustment 遮罩相同順序語義）
  for (const mask of masks) {
    if (mask.type === 'redeye') {
      applyRedeye(imageData, mask)
    }
  }

  const { width, height, data } = imageData

  for (const mask of masks) {
    if (mask.type === 'redeye' || !hasAdjustments(mask)) {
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
