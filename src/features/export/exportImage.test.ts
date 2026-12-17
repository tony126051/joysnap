import { describe, expect, it } from 'vitest'
import { assertExportSize, buildExportFileName } from './exportImage'

describe('buildExportFileName', () => {
  it('formats the local timestamp and extension', () => {
    expect(buildExportFileName(new Date(2026, 11, 17, 9, 5), 'png')).toBe(
      'joysnap-20261217-0905.png'
    )
  })
})

describe('assertExportSize', () => {
  it('accepts valid sizes', () => {
    expect(() => assertExportSize(800, 800)).not.toThrow()
    expect(() => assertExportSize(64, 4096)).not.toThrow()
  })

  it('rejects out-of-range or fractional sizes', () => {
    expect(() => assertExportSize(32, 800)).toThrow(/64–4096/)
    expect(() => assertExportSize(800, 5000)).toThrow(/64–4096/)
    expect(() => assertExportSize(800.5, 800)).toThrow(/64–4096/)
  })
})
