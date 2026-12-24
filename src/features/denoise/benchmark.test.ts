import { describe, expect, it } from 'vitest'
import {
  checkBenchmarkBudgets,
  createBenchmarkImage,
  measureBenchmark,
  PURE_SIGNAL_PIPELINES,
  type BenchmarkResult
} from './benchmark'

describe('PureSignal benchmark', () => {
  it('creates deterministic synthetic images with valid RGBA pixels', () => {
    const first = createBenchmarkImage(32, 32, 42)
    const second = createBenchmarkImage(32, 32, 42)
    expect(first.width).toBe(32)
    expect(first.height).toBe(32)
    expect(first.data.length).toBe(32 * 32 * 4)
    expect(Array.from(first.data)).toEqual(Array.from(second.data))
    expect(first.data[3]).toBe(255)

    const different = createBenchmarkImage(32, 32, 43)
    expect(Array.from(first.data)).not.toEqual(Array.from(different.data))
  })

  it('measures all five PureSignal pipelines with finite, bounded timings', () => {
    const results = measureBenchmark({
      width: 128,
      height: 128,
      seed: 7,
      warmup: 0,
      iterations: 1
    })

    expect(results.map((entry) => entry.name)).toEqual(PURE_SIGNAL_PIPELINES.map((p) => p.name))
    for (const entry of results) {
      expect(Number.isFinite(entry.medianMs)).toBe(true)
      expect(entry.medianMs).toBeGreaterThanOrEqual(0)
      expect(entry.iterations).toBe(1)
      // 128×128 的單次執行上限（遠高於實際耗時，只擋倒退到數量級變慢）
      expect(entry.medianMs).toBeLessThan(2000)
    }
  })

  it('reports median over multiple iterations and respects warmup', () => {
    const result: BenchmarkResult[] = measureBenchmark({
      width: 32,
      height: 32,
      seed: 1,
      pipelines: [PURE_SIGNAL_PIPELINES[0]!],
      warmup: 1,
      iterations: 3
    })
    expect(result).toHaveLength(1)
    expect(result[0]!.iterations).toBe(3)
    expect(result[0]!.medianMs).toBeGreaterThanOrEqual(0)
  })

  it('rejects invalid benchmark sizes', () => {
    expect(() => createBenchmarkImage(0, 16)).toThrow()
    expect(() => measureBenchmark({ width: 8, height: 8, iterations: 0 })).toThrow()
  })

  it('checks budgets against measured results', () => {
    const results = measureBenchmark({
      width: 32,
      height: 32,
      seed: 1,
      warmup: 0,
      iterations: 1,
      pipelines: [PURE_SIGNAL_PIPELINES[0]!]
    })
    const generous = checkBenchmarkBudgets(results, [
      { name: results[0]!.name, size: 32, maxMedianMs: 10_000, maxPeakRssBytes: 4 * 1024 ** 3 }
    ])
    expect(generous).toHaveLength(1)
    expect(generous[0]!.timeOk).toBe(true)
    expect(generous[0]!.memoryOk).toBe(true)

    const strict = checkBenchmarkBudgets(results, [
      { name: results[0]!.name, size: 32, maxMedianMs: -1, maxPeakRssBytes: -1 }
    ])
    expect(strict[0]!.timeOk).toBe(false)
    expect(strict[0]!.memoryOk).toBe(false)
  })
})
