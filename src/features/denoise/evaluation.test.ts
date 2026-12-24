import { describe, expect, it } from 'vitest'
import {
  addGaussianNoise,
  computeDenoiseMetrics,
  createCleanImage,
  evaluatePureSignalSuite,
  PURE_SIGNAL_CASES
} from './evaluation'

describe('AI denoise evaluation harness', () => {
  it('creates deterministic clean and noisy images', () => {
    const clean = createCleanImage(64, 64)
    const noisyA = addGaussianNoise(clean, 18, 7)
    const noisyB = addGaussianNoise(clean, 18, 7)
    expect(Array.from(noisyA.data)).toEqual(Array.from(noisyB.data))
    expect(Array.from(noisyA.data)).not.toEqual(Array.from(clean.data))
  })

  it('reports perfect metrics for identical images and worse metrics for noisy input', () => {
    const clean = createCleanImage(64, 64)
    const perfect = computeDenoiseMetrics(clean, clean)
    expect(perfect.mae).toBe(0)
    expect(perfect.psnr).toBe(Infinity)
    expect(perfect.ssim).toBe(1)

    const noisy = addGaussianNoise(clean, 25, 11)
    const degraded = computeDenoiseMetrics(clean, noisy)
    expect(degraded.mae).toBeGreaterThan(5)
    expect(degraded.psnr).toBeLessThan(30)
    expect(degraded.ssim).toBeLessThan(0.95)
  })

  it('evaluates all five PureSignal presets and improves over no-op', () => {
    const results = evaluatePureSignalSuite(128, 128, 18, 1337)
    expect(results.map((row) => row.name)).toEqual(PURE_SIGNAL_CASES.map((c) => c.name))
    const off = results.find((row) => row.name === 'off')!
    const iso = results.find((row) => row.name === 'ISO 3200')!
    expect(off.metrics.mae).toBeGreaterThan(5)
    expect(iso.metrics.mae).toBeLessThan(off.metrics.mae)
    expect(iso.metrics.psnr).toBeGreaterThan(off.metrics.psnr)
    expect(iso.metrics.ssim).toBeGreaterThan(off.metrics.ssim)
    for (const row of results) {
      expect(Number.isFinite(row.metrics.mae)).toBe(true)
      expect(Number.isFinite(row.metrics.psnr)).toBe(true)
      expect(row.metrics.ssim).toBeGreaterThanOrEqual(0)
      expect(row.metrics.ssim).toBeLessThanOrEqual(1)
    }
  })
})
