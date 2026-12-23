import { createCanvas } from '@/lib/canvas'
import { applyColorGrade } from './colorGrade'
import { comicize } from './comic'
import { applyCurve } from './curve'
import { emboss } from './emboss'
import { glitch } from './glitch'
import { halftone } from './halftone'
import { applyHsl } from './hsl'
import { lineArtize } from './lineArt'
import { applyLocalContrast } from './localContrast'
import { neon } from './neon'
import { applyNoiseReduction } from '@/features/denoise/noiseReduction'
import { waveletDenoise } from '@/features/denoise/waveletDenoise'
import { oilPaint } from './oilPaint'
import { pixelate } from './pixelate'
import { applyDehaze, applyVibrance } from './presence'
import { guidedFilter } from './skinSmoothing'
import { applySkinTone } from './skinTone'
import { applyTone, hasToneChanges } from './tone'
import { DEFAULT_ADJUSTMENTS, isDefaultAdjustments, type Adjustments } from './types'
import { vintage } from './vintage'
import { watercolor } from './watercolor'
import { applyTint } from './whiteBalance'

export function buildFilterString(adjustments: Adjustments): string {
  const brightness = Math.max(0, 1 + adjustments.brightness / 100)
  const contrast = Math.max(0, 1 + adjustments.contrast / 100)
  const saturation = Math.max(0, 1 + adjustments.saturation / 100)
  return `brightness(${brightness.toFixed(3)}) contrast(${contrast.toFixed(3)}) saturate(${saturation.toFixed(3)})`
}

function applySharpen(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number,
  mask: number
): void {
  const imageData = context.getImageData(0, 0, width, height)
  const data = imageData.data
  const source = new Uint8ClampedArray(data)
  const strength = amount * 1.5
  const maskThreshold = (Math.min(100, Math.max(0, mask)) / 100) * 120

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = (y * width + x) * 4

      if (maskThreshold > 0) {
        let minLuma = 255
        let maxLuma = 0
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            const neighbor = ((y + offsetY) * width + (x + offsetX)) * 4
            const luma =
              0.299 * (source[neighbor] ?? 0) +
              0.587 * (source[neighbor + 1] ?? 0) +
              0.114 * (source[neighbor + 2] ?? 0)
            minLuma = Math.min(minLuma, luma)
            maxLuma = Math.max(maxLuma, luma)
          }
        }
        if (maxLuma - minLuma < maskThreshold) {
          continue
        }
      }

      for (let channel = 0; channel < 3; channel += 1) {
        const value = source[index + channel] ?? 0
        const neighbors =
          (source[index - 4 + channel] ?? 0) +
          (source[index + 4 + channel] ?? 0) +
          (source[index - width * 4 + channel] ?? 0) +
          (source[index + width * 4 + channel] ?? 0)
        data[index + channel] = Math.min(
          255,
          Math.max(0, value + strength * (4 * value - neighbors))
        )
      }
    }
  }
  context.putImageData(imageData, 0, 0)
}

/** 就地套用色彩調整、色溫、柔化與銳化 */
export function applyAdjustments(canvas: HTMLCanvasElement, adjustments: Adjustments): void {
  if (isDefaultAdjustments(adjustments)) {
    return
  }
  const context = canvas.getContext('2d')
  if (!context) {
    return
  }

  const { width, height } = canvas
  const working = createCanvas(width, height)
  const workingContext = working.getContext('2d')
  if (!workingContext) {
    return
  }

  workingContext.filter = buildFilterString(adjustments)
  workingContext.drawImage(canvas, 0, 0)
  workingContext.filter = 'none'

  if (adjustments.temperature !== 0) {
    const strength = (Math.abs(adjustments.temperature) / 100) * 0.35
    workingContext.globalCompositeOperation = 'soft-light'
    workingContext.fillStyle =
      adjustments.temperature > 0
        ? `rgba(255, 146, 64, ${strength})`
        : `rgba(64, 146, 255, ${strength})`
    workingContext.fillRect(0, 0, width, height)
    workingContext.globalCompositeOperation = 'source-over'
  }

  if (adjustments.smooth > 0) {
    // 在較小的解析度做 guided filter（保邊緣磨皮），再放大與原圖混合
    const scale = Math.min(1, 1024 / Math.max(width, height, 1))
    const smoothWidth = Math.max(1, Math.round(width * scale))
    const smoothHeight = Math.max(1, Math.round(height * scale))
    const smoothed = createCanvas(smoothWidth, smoothHeight)
    const smoothedContext = smoothed.getContext('2d')
    if (smoothedContext) {
      smoothedContext.drawImage(working, 0, 0, smoothWidth, smoothHeight)
      const imageData = smoothedContext.getImageData(0, 0, smoothWidth, smoothHeight)
      const radius = Math.max(2, Math.round(Math.min(smoothWidth, smoothHeight) * 0.02))
      guidedFilter(imageData, radius, 60)
      smoothedContext.putImageData(imageData, 0, 0)
      workingContext.globalAlpha = (adjustments.smooth / 100) * 0.8
      workingContext.drawImage(smoothed, 0, 0, width, height)
      workingContext.globalAlpha = 1
    }
  }

  if (adjustments.noiseLuma > 0 || adjustments.noiseColor > 0) {
    const imageData = workingContext.getImageData(0, 0, width, height)
    applyNoiseReduction(imageData, adjustments.noiseLuma, adjustments.noiseColor)
    workingContext.putImageData(imageData, 0, 0)
  }

  if (adjustments.sharpen > 0) {
    applySharpen(workingContext, width, height, adjustments.sharpen / 100, adjustments.sharpenMask)
  }

  const effects: Array<[number, (image: ImageData, strength: number) => ImageData]> = [
    [adjustments.wavelet, waveletDenoise],
    [adjustments.comic, comicize],
    [adjustments.lineArt, lineArtize],
    [adjustments.halftone, halftone],
    [adjustments.vintage, vintage],
    [adjustments.pixelate, pixelate],
    [adjustments.glitch, glitch],
    [adjustments.emboss, emboss],
    [adjustments.neon, neon],
    [adjustments.oilPaint, oilPaint],
    [adjustments.watercolor, watercolor]
  ]

  // 清晰度／紋理：以模糊版本作為低頻基準
  if (adjustments.texture > 0 || adjustments.clarity > 0) {
    const applyClarity = (radiusRatio: number, amount: number): void => {
      const blurredCanvas = createCanvas(width, height)
      const blurredContext = blurredCanvas.getContext('2d')
      if (!blurredContext) {
        return
      }
      blurredContext.filter = `blur(${Math.max(1, Math.min(width, height) * radiusRatio).toFixed(2)}px)`
      blurredContext.drawImage(working, 0, 0)
      const base = workingContext.getImageData(0, 0, width, height)
      const blurred = blurredContext.getImageData(0, 0, width, height)
      applyLocalContrast(base, blurred, amount)
      workingContext.putImageData(base, 0, 0)
    }
    if (adjustments.texture > 0) {
      applyClarity(0.006, adjustments.texture / 100)
    }
    if (adjustments.clarity > 0) {
      applyClarity(0.02, adjustments.clarity / 100)
    }
  }

  const needsPixelPass =
    hasToneChanges(adjustments) ||
    adjustments.tint !== 0 ||
    adjustments.skinTone !== 0 ||
    adjustments.vibrance !== 0 ||
    adjustments.dehaze !== 0 ||
    adjustments.curve !== DEFAULT_ADJUSTMENTS.curve ||
    adjustments.hsl !== DEFAULT_ADJUSTMENTS.hsl ||
    adjustments.colorGrade !== DEFAULT_ADJUSTMENTS.colorGrade ||
    effects.some(([strength]) => strength > 0)

  if (needsPixelPass) {
    const imageData = workingContext.getImageData(0, 0, width, height)
    applyTone(imageData, adjustments)
    applyTint(imageData, adjustments.tint)
    applySkinTone(imageData, adjustments.skinTone)
    applyVibrance(imageData, adjustments.vibrance)
    applyDehaze(imageData, adjustments.dehaze)
    applyHsl(imageData, adjustments.hsl)
    applyColorGrade(imageData, adjustments.colorGrade)
    applyCurve(imageData, adjustments.curve)
    for (const [strength, effect] of effects) {
      if (strength > 0) {
        effect(imageData, strength)
      }
    }
    workingContext.putImageData(imageData, 0, 0)
  }

  context.clearRect(0, 0, width, height)
  context.drawImage(working, 0, 0)
}
