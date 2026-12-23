/// <reference types="node" />
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { decodePng, encodePng } from './png'

export interface CompareImagesOptions {
  /** Maximum allowed absolute per-channel difference (0–255) before a pixel counts as mismatched. */
  channelTolerance?: number
}

export interface ImageComparisonResult {
  totalPixels: number
  mismatchedPixels: number
  mismatchRatio: number
  maxChannelDiff: number
  meanAbsoluteError: number
  firstMismatch: { x: number; y: number; diff: number } | null
}

export interface GoldenAssertionOptions extends CompareImagesOptions {
  /** Maximum allowed fraction of mismatched pixels (0–1). Defaults to 0. */
  maxMismatchRatio?: number
  /** Directory storing golden PNG files. */
  goldenDir?: string
  /** Overwrite golden PNG instead of failing. Defaults to `process.env.UPDATE_GOLDEN === '1'`. */
  updateGolden?: boolean
}

const DEFAULT_GOLDEN_DIR = resolve(process.cwd(), 'src/testing/__goldens__')

/**
 * Generates a deterministic synthetic portrait ImageData containing:
 * - Sky/backdrop gradient
 * - Dark shoulder silhouette
 * - Skin-tone face region with eyes, red-eye pupils, and high-contrast edges
 * - Subtle deterministic grain for testing denoise/smoothing pipelines
 */
export function createSyntheticPortrait(width = 64, height = 64): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  const cx = width / 2
  const cy = height * 0.42
  const faceRx = width * 0.24
  const faceRy = height * 0.3

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4
      const nx = x / Math.max(1, width - 1)
      const ny = y / Math.max(1, height - 1)

      // Backdrop gradient + subtle diagonal pattern
      let r = Math.round(70 + nx * 80 + ((x + y) % 4 === 0 ? 4 : -4))
      let g = Math.round(115 + ny * 60)
      let b = Math.round(180 - nx * 40 + ny * 30)

      // Shoulder silhouette
      const shoulderDx = (x - cx) / (width * 0.42)
      const shoulderDy = (y - height * 0.95) / (height * 0.32)
      if (shoulderDx * shoulderDx + shoulderDy * shoulderDy <= 1) {
        r = 38
        g = 48
        b = 68
      }

      // Face oval (warm skin tone with deterministic micro-texture)
      const faceDx = (x - cx) / faceRx
      const faceDy = (y - cy) / faceRy
      if (faceDx * faceDx + faceDy * faceDy <= 1) {
        const grain = ((x * 37 + y * 17) % 7) - 3
        r = 222 + grain
        g = 176 + grain
        b = 148 + grain
      }

      // Left & right eyes (with red-dominant pupils for redeye/local mask testing)
      const eyeY = cy - faceRy * 0.15
      const leftEyeDist = Math.hypot(x - (cx - faceRx * 0.36), y - eyeY)
      const rightEyeDist = Math.hypot(x - (cx + faceRx * 0.36), y - eyeY)
      const eyeRadius = Math.max(1.5, width * 0.045)
      if (leftEyeDist <= eyeRadius || rightEyeDist <= eyeRadius) {
        r = 205
        g = 28
        b = 28
      }

      // Mouth / high-contrast edge bar
      if (
        Math.abs(x - cx) <= faceRx * 0.35 &&
        Math.abs(y - (cy + faceRy * 0.42)) <= Math.max(1, height * 0.025)
      ) {
        r = 140
        g = 72
        b = 70
      }

      data[idx] = Math.min(255, Math.max(0, r))
      data[idx + 1] = Math.min(255, Math.max(0, g))
      data[idx + 2] = Math.min(255, Math.max(0, b))
      data[idx + 3] = 255
    }
  }

  return { data, width, height } as ImageData
}

/** Compares two RGBA ImageData buffers and returns pixel-level diff metrics. */
export function compareImages(
  actual: ImageData,
  expected: ImageData,
  options: CompareImagesOptions = {}
): ImageComparisonResult {
  if (actual.width !== expected.width || actual.height !== expected.height) {
    throw new Error(
      `Dimension mismatch: actual ${actual.width}x${actual.height} vs expected ${expected.width}x${expected.height}`
    )
  }

  const channelTolerance = options.channelTolerance ?? 0
  const totalPixels = actual.width * actual.height
  let mismatchedPixels = 0
  let maxChannelDiff = 0
  let totalAbsDiff = 0
  let firstMismatch: { x: number; y: number; diff: number } | null = null

  for (let i = 0; i < totalPixels; i += 1) {
    const base = i * 4
    let pixelMaxDiff = 0
    for (let c = 0; c < 4; c += 1) {
      const diff = Math.abs((actual.data[base + c] ?? 0) - (expected.data[base + c] ?? 0))
      totalAbsDiff += diff
      if (diff > pixelMaxDiff) {
        pixelMaxDiff = diff
      }
    }

    if (pixelMaxDiff > maxChannelDiff) {
      maxChannelDiff = pixelMaxDiff
    }
    if (pixelMaxDiff > channelTolerance) {
      mismatchedPixels += 1
      if (!firstMismatch) {
        firstMismatch = {
          x: i % actual.width,
          y: Math.floor(i / actual.width),
          diff: pixelMaxDiff
        }
      }
    }
  }

  return {
    totalPixels,
    mismatchedPixels,
    mismatchRatio: totalPixels > 0 ? mismatchedPixels / totalPixels : 0,
    maxChannelDiff,
    meanAbsoluteError: totalPixels > 0 ? totalAbsDiff / (totalPixels * 4) : 0,
    firstMismatch
  }
}

/** Asserts that `actual` matches the stored golden PNG `<name>.png` within tolerance. */
export function assertImageMatchesGolden(
  name: string,
  actual: ImageData,
  options: GoldenAssertionOptions = {}
): ImageComparisonResult {
  const goldenDir = options.goldenDir ?? DEFAULT_GOLDEN_DIR
  const updateGolden = options.updateGolden ?? process.env.UPDATE_GOLDEN === '1'
  const goldenPath = resolve(goldenDir, `${name}.png`)

  if (updateGolden) {
    mkdirSync(dirname(goldenPath), { recursive: true })
    writeFileSync(goldenPath, encodePng(actual))
    return compareImages(actual, actual, options)
  }

  if (!existsSync(goldenPath)) {
    throw new Error(
      `Golden image not found: ${goldenPath}. Run with UPDATE_GOLDEN=1 to generate it.`
    )
  }

  const expected = decodePng(readFileSync(goldenPath))
  const result = compareImages(actual, expected, options)
  const maxMismatchRatio = options.maxMismatchRatio ?? 0

  if (result.mismatchRatio > maxMismatchRatio) {
    const first = result.firstMismatch
      ? `first=(${result.firstMismatch.x},${result.firstMismatch.y} diff=${result.firstMismatch.diff})`
      : 'first=none'
    throw new Error(
      `Image regression mismatch for "${name}": ` +
        `mismatched=${result.mismatchedPixels}/${result.totalPixels} (${(result.mismatchRatio * 100).toFixed(2)}% > ${(maxMismatchRatio * 100).toFixed(2)}%), ` +
        `maxDiff=${result.maxChannelDiff}, mae=${result.meanAbsoluteError.toFixed(3)}, ${first}. ` +
        `Run with UPDATE_GOLDEN=1 if this change is intentional.`
    )
  }

  return result
}
