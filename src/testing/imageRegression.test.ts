/// <reference types="node" />
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  assertImageMatchesGolden,
  compareImages,
  createSyntheticPortrait
} from './imageRegression'
import { decodePng, encodePng } from './png'

const tempDirs: string[] = []

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'joysnap-img-reg-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('png codec', () => {
  it('round-trips RGBA ImageData losslessly', () => {
    const original = createSyntheticPortrait(32, 24)
    const encoded = encodePng(original)
    const decoded = decodePng(encoded)

    expect(decoded.width).toBe(32)
    expect(decoded.height).toBe(24)
    expect(Array.from(decoded.data)).toEqual(Array.from(original.data))
  })

  it('rejects corrupted PNG signatures', () => {
    expect(() => decodePng(new Uint8Array([1, 2, 3, 4]))).toThrow()
  })
})

describe('compareImages', () => {
  it('reports zero mismatch for identical images', () => {
    const a = createSyntheticPortrait(16, 16)
    const b = createSyntheticPortrait(16, 16)
    const result = compareImages(a, b, { channelTolerance: 0 })

    expect(result.mismatchedPixels).toBe(0)
    expect(result.mismatchRatio).toBe(0)
    expect(result.maxChannelDiff).toBe(0)
    expect(result.meanAbsoluteError).toBe(0)
    expect(result.firstMismatch).toBeNull()
  })

  it('detects per-channel diffs beyond tolerance and ignores within tolerance', () => {
    const expected = createSyntheticPortrait(10, 10)
    const actual = createSyntheticPortrait(10, 10)
    // Shift pixel (2, 3) by +2 on R, and pixel (5, 5) by +10 on G
    const idxSmall = (3 * 10 + 2) * 4
    actual.data[idxSmall] = Math.min(255, (actual.data[idxSmall] ?? 0) + 2)
    const idxLarge = (5 * 10 + 5) * 4 + 1
    actual.data[idxLarge] = Math.min(255, (actual.data[idxLarge] ?? 0) + 10)

    const result = compareImages(actual, expected, { channelTolerance: 2 })
    expect(result.mismatchedPixels).toBe(1)
    expect(result.mismatchRatio).toBeCloseTo(1 / 100)
    expect(result.maxChannelDiff).toBe(10)
    expect(result.firstMismatch).toEqual({ x: 5, y: 5, diff: 10 })
  })

  it('throws on dimension mismatch', () => {
    const a = createSyntheticPortrait(16, 16)
    const b = createSyntheticPortrait(8, 8)
    expect(() => compareImages(a, b)).toThrow(/Dimension mismatch/)
  })
})

describe('assertImageMatchesGolden', () => {
  it('creates golden when updateGolden is true and passes on subsequent comparison', () => {
    const goldenDir = makeTempDir()
    const portrait = createSyntheticPortrait(24, 24)

    assertImageMatchesGolden('sample', portrait, { goldenDir, updateGolden: true })
    assertImageMatchesGolden('sample', portrait, { goldenDir, updateGolden: false })
  })

  it('throws diagnostic error when golden is missing or pixels diverge', () => {
    const goldenDir = makeTempDir()
    const portrait = createSyntheticPortrait(24, 24)

    expect(() =>
      assertImageMatchesGolden('missing', portrait, { goldenDir, updateGolden: false })
    ).toThrow(/Golden image not found/)

    assertImageMatchesGolden('sample', portrait, { goldenDir, updateGolden: true })
    const altered = createSyntheticPortrait(24, 24)
    altered.data[0] = ((altered.data[0] ?? 0) + 50) % 256

    expect(() =>
      assertImageMatchesGolden('sample', altered, {
        goldenDir,
        updateGolden: false,
        channelTolerance: 0,
        maxMismatchRatio: 0
      })
    ).toThrow(/Image regression mismatch/)
  })
})
