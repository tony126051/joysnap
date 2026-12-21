import { describe, expect, it } from 'vitest'
import { clamp, clampByte } from './math'

describe('clamp', () => {
  it('returns the value when inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5)
  })

  it('clamps below the minimum and above the maximum', () => {
    expect(clamp(-2, 0, 10)).toBe(0)
    expect(clamp(12, 0, 10)).toBe(10)
  })
})

describe('clampByte', () => {
  it('rounds and clamps to a byte', () => {
    expect(clampByte(12.6)).toBe(13)
    expect(clampByte(-5)).toBe(0)
    expect(clampByte(300)).toBe(255)
  })
})
