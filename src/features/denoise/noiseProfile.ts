export interface NoiseProfile {
  /** 亮度雜訊標準差（8-bit 尺度） */
  luma: number
  /** 色彩雜訊標準差（Cb/Cr 平均） */
  chroma: number
}

const MAX_SAMPLES = 256

function median(values: number[]): number {
  if (values.length === 0) {
    return 0
  }
  values.sort((a, b) => a - b)
  return values[Math.floor(values.length / 2)]!
}

/**
 * 以 3×3 Laplacian 響應的中位數估計雜訊（Immerkær 法，改用中位數抵抗邊緣）。
 * 只取樣到約 256×256 個點，因此大圖也很快。
 */
export function estimateNoise(imageData: ImageData): NoiseProfile {
  const { width, height, data } = imageData
  if (width < 3 || height < 3) {
    return { luma: 0, chroma: 0 }
  }

  const stride = Math.max(1, Math.ceil(Math.max(width, height) / MAX_SAMPLES))
  const lumaResponses: number[] = []
  const cbResponses: number[] = []
  const crResponses: number[] = []

  for (let y = 1; y < height - 1; y += stride) {
    for (let x = 1; x < width - 1; x += stride) {
      let luma = 0
      let cb = 0
      let cr = 0
      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          const weight =
            offsetX === 0 && offsetY === 0 ? 4 : offsetX === 0 || offsetY === 0 ? -2 : 1
          const offset = ((y + offsetY) * width + (x + offsetX)) * 4
          const red = data[offset]!
          const green = data[offset + 1]!
          const blue = data[offset + 2]!
          luma += weight * (0.299 * red + 0.587 * green + 0.114 * blue)
          cb += weight * (-0.168736 * red - 0.331264 * green + 0.5 * blue)
          cr += weight * (0.5 * red - 0.418688 * green - 0.081312 * blue)
        }
      }
      lumaResponses.push(Math.abs(luma))
      cbResponses.push(Math.abs(cb))
      crResponses.push(Math.abs(cr))
    }
  }

  // Laplacian 響應的標準差 = 6σ；高斯雜訊的中位數絕對值 = 0.6745σ
  const sigma = (responses: number[]): number => median(responses) / (0.6745 * 6)

  return {
    luma: sigma(lumaResponses),
    chroma: (sigma(cbResponses) + sigma(crResponses)) / 2
  }
}

export interface IsoDenoisePreset {
  iso: number
  luma: number
  color: number
  wavelet: number
}

/** 以 A7C II 等 33MP 全片幅的經驗值調的起始點（ISO 100–12800） */
export const ISO_DENOISE_PRESETS: IsoDenoisePreset[] = [
  { iso: 100, luma: 5, color: 10, wavelet: 10 },
  { iso: 400, luma: 10, color: 20, wavelet: 20 },
  { iso: 800, luma: 20, color: 30, wavelet: 30 },
  { iso: 1600, luma: 30, color: 45, wavelet: 40 },
  { iso: 3200, luma: 45, color: 60, wavelet: 55 },
  { iso: 6400, luma: 60, color: 75, wavelet: 65 },
  { iso: 12800, luma: 75, color: 90, wavelet: 80 }
]

export function isoPresetForIso(iso: number): IsoDenoisePreset | null {
  return ISO_DENOISE_PRESETS.find((preset) => preset.iso === iso) ?? null
}

/** 目前三個滑桿值若剛好等於某個 ISO 預設，回傳該 ISO；否則 null */
export function matchingIsoPreset(luma: number, color: number, wavelet: number): number | null {
  const preset = ISO_DENOISE_PRESETS.find(
    (candidate) =>
      candidate.luma === luma && candidate.color === color && candidate.wavelet === wavelet
  )
  return preset ? preset.iso : null
}
