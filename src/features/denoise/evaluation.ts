import { applyNoiseReduction } from './noiseReduction'
import { isoPresetForIso } from './noiseProfile'
import { waveletDenoise } from './waveletDenoise'

export interface DenoiseMetrics {
  mae: number
  psnr: number
  ssim: number
}

export interface DenoiseCase {
  name: string
  luma: number
  color: number
  wavelet: number
}

export interface DenoiseEvaluation extends DenoiseCase {
  metrics: DenoiseMetrics
}

export const PURE_SIGNAL_CASES: DenoiseCase[] = [
  { name: 'off', luma: 0, color: 0, wavelet: 0 },
  { name: 'light', luma: 20, color: 25, wavelet: 20 },
  { name: 'medium', luma: 45, color: 50, wavelet: 40 },
  { name: 'strong', luma: 75, color: 70, wavelet: 80 },
  { name: 'ISO 3200', ...(isoPresetForIso(3200) ?? { luma: 45, color: 60, wavelet: 55 }) }
]

function nextRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

/** 決定性乾淨合成圖（與 T5 基準分開，專注去噪品質量測） */
export function createCleanImage(width: number, height: number): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const face =
        Math.abs(x - width / 2) < width * 0.18 && Math.abs(y - height * 0.42) < height * 0.24
      const edge = x < 2 || y < 2 || x > width - 3 || y > height - 3
      const baseR = edge ? 30 : face ? 205 : 70 + (x / width) * 55
      const baseG = edge ? 30 : face ? 155 : 105 + (y / height) * 40
      const baseB = edge ? 30 : face ? 125 : 150 - (x / width) * 25
      data[offset] = baseR
      data[offset + 1] = baseG
      data[offset + 2] = baseB
      data[offset + 3] = 255
    }
  }
  return { data, width, height } as ImageData
}

/** 以 Box-Muller 加入決定性高斯雜訊（色彩雜訊為每通道 independently） */
export function addGaussianNoise(image: ImageData, sigma: number, seed = 1337): ImageData {
  const data = new Uint8ClampedArray(image.data)
  const random = nextRandom(seed)
  for (let offset = 0; offset < data.length; offset += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      const u = Math.max(1e-9, random())
      const v = random()
      const gaussian = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sigma
      data[offset + channel] = Math.min(255, Math.max(0, Math.round((data[offset + channel] ?? 0) + gaussian)))
    }
  }
  return { data, width: image.width, height: image.height } as ImageData
}

/** MAE、PSNR 與 8×8 區塊平均 SSIM（亮度通道，無新依賴） */
export function computeDenoiseMetrics(clean: ImageData, result: ImageData): DenoiseMetrics {
  const { width, height } = clean
  const count = width * height
  let squaredError = 0
  let absoluteError = 0
  for (let index = 0; index < count; index += 1) {
    const offset = index * 4
    for (let channel = 0; channel < 3; channel += 1) {
      const diff = (clean.data[offset + channel] ?? 0) - (result.data[offset + channel] ?? 0)
      squaredError += diff * diff
      absoluteError += Math.abs(diff)
    }
  }
  const mse = squaredError / (count * 3)
  const mae = absoluteError / (count * 3)
  const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse)

  const luma = (image: ImageData, x: number, y: number): number => {
    const offset = (y * width + x) * 4
    return (
      0.299 * (image.data[offset] ?? 0) +
      0.587 * (image.data[offset + 1] ?? 0) +
      0.114 * (image.data[offset + 2] ?? 0)
    )
  }
  const c1 = (0.01 * 255) ** 2
  const c2 = (0.03 * 255) ** 2
  let ssimSum = 0
  let blocks = 0
  const block = 8
  for (let by = 0; by + block <= height; by += block) {
    for (let bx = 0; bx + block <= width; bx += block) {
      let meanA = 0
      let meanB = 0
      for (let y = by; y < by + block; y += 1) {
        for (let x = bx; x < bx + block; x += 1) {
          meanA += luma(clean, x, y)
          meanB += luma(result, x, y)
        }
      }
      meanA /= block * block
      meanB /= block * block
      let varA = 0
      let varB = 0
      let cov = 0
      for (let y = by; y < by + block; y += 1) {
        for (let x = bx; x < bx + block; x += 1) {
          const a = luma(clean, x, y) - meanA
          const b = luma(result, x, y) - meanB
          varA += a * a
          varB += b * b
          cov += a * b
        }
      }
      varA /= block * block - 1
      varB /= block * block - 1
      cov /= block * block - 1
      ssimSum +=
        ((2 * meanA * meanB + c1) * (2 * cov + c2)) /
        ((meanA * meanA + meanB * meanB + c1) * (varA + varB + c2))
      blocks += 1
    }
  }
  return { mae, psnr, ssim: blocks > 0 ? ssimSum / blocks : 1 }
}

/** 依 render.ts 的順序（先 applyNoiseReduction 再 waveletDenoise）評估一組設定 */
export function evaluatePureSignalCase(clean: ImageData, noisy: ImageData, config: DenoiseCase): DenoiseEvaluation {
  const working = { data: new Uint8ClampedArray(noisy.data), width: noisy.width, height: noisy.height } as ImageData
  applyNoiseReduction(working, config.luma, config.color)
  if (config.wavelet > 0) {
    waveletDenoise(working, config.wavelet)
  }
  return { ...config, metrics: computeDenoiseMetrics(clean, working) }
}

export function evaluatePureSignalSuite(
  width = 128,
  height = 128,
  sigma = 18,
  seed = 1337
): DenoiseEvaluation[] {
  const clean = createCleanImage(width, height)
  const noisy = addGaussianNoise(clean, sigma, seed)
  return PURE_SIGNAL_CASES.map((config) => evaluatePureSignalCase(clean, noisy, config))
}

export function formatEvaluationResults(results: DenoiseEvaluation[], sigma: number): string {
  const lines = [
    `PureSignal 去噪基線（合成高斯雜訊 σ=${sigma}，128×128）`,
    '設定                 亮度   色彩   小波     MAE      PSNR     SSIM',
    '-------------------- -----  -----  -----  -------  -------  -------'
  ]
  for (const row of results) {
    lines.push(
      `${row.name.padEnd(20)} ${String(row.luma).padStart(5)} ${String(row.color).padStart(5)} ` +
        `${String(row.wavelet).padStart(5)}  ${row.metrics.mae.toFixed(2).padStart(7)}  ` +
        `${row.metrics.psnr.toFixed(2).padStart(7)}  ${row.metrics.ssim.toFixed(4).padStart(7)}`
    )
  }
  return lines.join('\n')
}
