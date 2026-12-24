import { clampByte } from '../../lib/math'
import { guidedFilter } from '../adjustments/skinSmoothing'
import { estimateNoise } from './noiseProfile'
import { applyNoiseReduction } from './noiseReduction'
import { waveletDenoise } from './waveletDenoise'

export interface BenchmarkPipeline {
  name: string
  run: (image: ImageData) => void
}

export interface BenchmarkOptions {
  width?: number
  height?: number
  seed?: number
  warmup?: number
  iterations?: number
  pipelines?: BenchmarkPipeline[]
}

export interface BenchmarkResult {
  name: string
  width: number
  height: number
  iterations: number
  minMs: number
  medianMs: number
  maxMs: number
  /** 相對於執行開始的 heap 增量（位元組）；無法取 GC 時為 null */
  heapDeltaBytes: number | null
  /** 執行期間的 process RSS 峰值（位元組）；非 Node 環境為 null */
  peakRssBytes: number | null
}

export interface BenchmarkBudget {
  name: string
  size: number
  maxMedianMs: number
  maxPeakRssBytes: number
}

export interface BudgetCheck {
  name: string
  size: number
  medianMs: number
  maxMedianMs: number
  peakRssBytes: number | null
  maxPeakRssBytes: number
  timeOk: boolean
  memoryOk: boolean
}

/**
 * 2026-12-24 Linux 實測 2048×2048 中位數 × ~2 緩衝，與 RSS 峰值 × ~1.5 緩衝。
 * 用來擋住演算法退化成 O(n²) 或大量暫存配置，不是硬性 SLA。
 */
export const PURE_SIGNAL_BUDGETS: BenchmarkBudget[] = [
  { name: 'estimateNoise', size: 2048, maxMedianMs: 500, maxPeakRssBytes: 512 * 1024 * 1024 },
  {
    name: 'applyNoiseReduction (color)',
    size: 2048,
    maxMedianMs: 6000,
    maxPeakRssBytes: 900 * 1024 * 1024
  },
  {
    name: 'applyNoiseReduction (luma)',
    size: 2048,
    maxMedianMs: 4000,
    maxPeakRssBytes: 900 * 1024 * 1024
  },
  { name: 'waveletDenoise', size: 2048, maxMedianMs: 3000, maxPeakRssBytes: 900 * 1024 * 1024 },
  {
    name: 'guidedFilter (smoothing)',
    size: 2048,
    maxMedianMs: 2000,
    maxPeakRssBytes: 900 * 1024 * 1024
  }
]

export function checkBenchmarkBudgets(
  results: BenchmarkResult[],
  budgets: BenchmarkBudget[] = PURE_SIGNAL_BUDGETS
): BudgetCheck[] {
  return results
    .filter((row) => budgets.some((budget) => budget.name === row.name && budget.size === row.width))
    .map((row) => {
      const budget = budgets.find((b) => b.name === row.name && b.size === row.width)!
      return {
        name: row.name,
        size: row.width,
        medianMs: row.medianMs,
        maxMedianMs: budget.maxMedianMs,
        peakRssBytes: row.peakRssBytes,
        maxPeakRssBytes: budget.maxPeakRssBytes,
        timeOk: row.medianMs <= budget.maxMedianMs,
        memoryOk: row.peakRssBytes === null || row.peakRssBytes <= budget.maxPeakRssBytes
      }
    })
}

/** 五個 PureSignal 核心管線：雜訊估計、色彩／亮度降噪、小波降噪、磨皮 */
export const PURE_SIGNAL_PIPELINES: BenchmarkPipeline[] = [
  { name: 'estimateNoise', run: (image) => void estimateNoise(image) },
  {
    name: 'applyNoiseReduction (color)',
    run: (image) => void applyNoiseReduction(image, 0, 60)
  },
  {
    name: 'applyNoiseReduction (luma)',
    run: (image) => void applyNoiseReduction(image, 45, 0)
  },
  { name: 'waveletDenoise', run: (image) => void waveletDenoise(image, 55) },
  {
    name: 'guidedFilter (smoothing)',
    run: (image) => {
      const width = image.width
      const height = image.height
      const scale = Math.min(1, 1024 / Math.max(width, height, 1))
      const sw = Math.max(1, Math.round(width * scale))
      const sh = Math.max(1, Math.round(height * scale))
      const source = new Uint8ClampedArray(width * height * 4)
      source.set(image.data)
      const small = new Uint8ClampedArray(sw * sh * 4)
      for (let y = 0; y < sh; y += 1) {
        const sy = Math.min(height - 1, Math.floor((y / sh) * height))
        for (let x = 0; x < sw; x += 1) {
          const sx = Math.min(width - 1, Math.floor((x / sw) * width))
          const from = (sy * width + sx) * 4
          const to = (y * sw + x) * 4
          small[to] = source[from]!
          small[to + 1] = source[from + 1]!
          small[to + 2] = source[from + 2]!
          small[to + 3] = 255
        }
      }
      const radius = Math.max(2, Math.round(Math.min(sw, sh) * 0.02))
      guidedFilter({ data: small, width: sw, height: sh } as ImageData, radius, 60)
    }
  }
]

function nextRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

/** 決定性合成圖：漸層背景、膚色區塊與高斯近似雜訊，確保每次基準輸入一致。 */
export function createBenchmarkImage(width: number, height: number, seed = 1): ImageData {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3) {
    throw new Error('基準影像尺寸必須為 ≥ 3 的整數')
  }
  const data = new Uint8ClampedArray(width * height * 4)
  const random = nextRandom(seed)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const gradient = (x / width) * 60 + (y / height) * 30
      const isFace = Math.abs(x - width / 2) < width * 0.2 && Math.abs(y - height * 0.4) < height * 0.25
      const baseR = isFace ? 200 : 60 + gradient
      const baseG = isFace ? 150 : 90 + gradient
      const baseB = isFace ? 120 : 140 + gradient
      const noise = (random() + random() + random() - 1.5) * 24
      data[offset] = clampByte(baseR + noise)
      data[offset + 1] = clampByte(baseG + noise)
      data[offset + 2] = clampByte(baseB + noise)
      data[offset + 3] = 255
    }
  }
  return { data, width, height } as ImageData
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? ((sorted[middle - 1]! + sorted[middle]!) / 2) : sorted[middle]!
}

function cloneImage(image: ImageData): ImageData {
  return { data: new Uint8ClampedArray(image.data), width: image.width, height: image.height } as ImageData
}

function memorySnapshot(): { heap: number | null; rss: number | null } {
  const memory = (globalThis as { process?: { memoryUsage?: () => { heapUsed: number; rss: number } } })
    .process?.memoryUsage?.()
  return { heap: memory?.heapUsed ?? null, rss: memory?.rss ?? null }
}

function collectGarbage(): void {
  const gc = (globalThis as { gc?: () => void }).gc
  gc?.()
}

/** 以 warmup + 多次執行取中位數，避免單次抖動；每次都從同一份來源影像複製。 */
export function measureBenchmark(options: BenchmarkOptions = {}): BenchmarkResult[] {
  const width = options.width ?? 256
  const height = options.height ?? 256
  const seed = options.seed ?? 1
  const warmup = options.warmup ?? 1
  const iterations = options.iterations ?? 3
  const pipelines = options.pipelines ?? PURE_SIGNAL_PIPELINES

  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3) {
    throw new Error('基準影像尺寸必須為 ≥ 3 的整數')
  }
  if (!Number.isInteger(warmup) || warmup < 0 || !Number.isInteger(iterations) || iterations < 1) {
    throw new Error('warmup 必須 ≥ 0 且 iterations 必須 ≥ 1')
  }

  const source = createBenchmarkImage(width, height, seed)
  const results: BenchmarkResult[] = []

  for (const pipeline of pipelines) {
    for (let i = 0; i < warmup; i += 1) {
      pipeline.run(cloneImage(source))
    }
    collectGarbage()
    const before = memorySnapshot()
    const timings: number[] = []
    let peakRss: number | null = before.rss
    for (let i = 0; i < iterations; i += 1) {
      const image = cloneImage(source)
      const start = performance.now()
      pipeline.run(image)
      timings.push(performance.now() - start)
      const currentRss = memorySnapshot().rss
      if (currentRss !== null) {
        peakRss = peakRss === null ? currentRss : Math.max(peakRss, currentRss)
      }
    }
    const after = memorySnapshot()
    results.push({
      name: pipeline.name,
      width,
      height,
      iterations,
      minMs: Math.min(...timings),
      medianMs: median(timings),
      maxMs: Math.max(...timings),
      heapDeltaBytes: before.heap !== null && after.heap !== null ? after.heap - before.heap : null,
      peakRssBytes: before.rss !== null && peakRss !== null ? peakRss : null
    })
  }

  return results
}

export function formatBenchmarkResults(results: BenchmarkResult[]): string {
  const lines = [
    'Pipeline                         Size        Median     Min       Max      Heap Δ    Peak RSS',
    '-------------------------------- ----------- --------- --------- --------- --------- ---------'
  ]
  const mb = (bytes: number | null): string =>
    bytes === null ? 'n/a' : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  for (const row of results) {
    lines.push(
      `${row.name.padEnd(32)} ${`${row.width}×${row.height}`.padEnd(11)} ` +
        `${row.medianMs.toFixed(1).padStart(7)}ms ` +
        `${row.minMs.toFixed(1).padStart(7)}ms ` +
        `${row.maxMs.toFixed(1).padStart(7)}ms ` +
        `${mb(row.heapDeltaBytes).padStart(9)} ${mb(row.peakRssBytes).padStart(9)}`
    )
  }
  return lines.join('\n')
}
