import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_GALLERY_ID,
  GALLERY_BACKGROUNDS,
  getGalleryBackground,
  isGalleryBackgroundId
} from './gallery'

type Operation = [string, ...unknown[]]

interface GradientStub {
  id: number
  addColorStop: (offset: number, color: string) => void
}

function createContext() {
  const operations: Operation[] = []
  let gradientCount = 0
  let fillStyle: string | CanvasGradient = ''
  let globalAlpha = 1

  const createGradient =
    (kind: 'createLinearGradient' | 'createRadialGradient') =>
    (...args: unknown[]): CanvasGradient => {
      gradientCount += 1
      const id = gradientCount
      operations.push([kind, id, ...args])
      const gradient: GradientStub = {
        id,
        addColorStop: (offset: number, color: string) => {
          operations.push(['addColorStop', id, offset, color])
        }
      }
      return gradient as unknown as CanvasGradient
    }

  const record =
    (name: string) =>
    (...args: unknown[]): void => {
      operations.push([name, ...args])
    }

  const context = {
    operations,
    get fillStyle(): string | CanvasGradient {
      return fillStyle
    },
    set fillStyle(value: string | CanvasGradient) {
      fillStyle = value
      const described =
        typeof value === 'string'
          ? value
          : `gradient:${(value as unknown as GradientStub).id}`
      operations.push(['set fillStyle', described])
    },
    get globalAlpha(): number {
      return globalAlpha
    },
    set globalAlpha(value: number) {
      globalAlpha = value
      operations.push(['set globalAlpha', value])
    },
    globalCompositeOperation: 'source-over',
    lineWidth: 1,
    save: vi.fn(record('save')),
    restore: vi.fn(record('restore')),
    translate: vi.fn(record('translate')),
    rotate: vi.fn(record('rotate')),
    scale: vi.fn(record('scale')),
    beginPath: vi.fn(record('beginPath')),
    closePath: vi.fn(record('closePath')),
    moveTo: vi.fn(record('moveTo')),
    lineTo: vi.fn(record('lineTo')),
    arc: vi.fn(record('arc')),
    fill: vi.fn(record('fill')),
    fillRect: vi.fn(record('fillRect')),
    clearRect: vi.fn(record('clearRect')),
    createLinearGradient: vi.fn(createGradient('createLinearGradient')),
    createRadialGradient: vi.fn(createGradient('createRadialGradient'))
  }
  return context as unknown as CanvasRenderingContext2D & { operations: Operation[] }
}

function stateAtFirstFullCanvasFill(
  operations: Operation[],
  width: number,
  height: number
): { alpha: number; fillStyle: string } {
  let fillStyle = ''
  let globalAlpha = 1
  for (const operation of operations) {
    const [name, first] = operation
    if (name === 'set fillStyle') {
      fillStyle = String(first)
      continue
    }
    if (name === 'set globalAlpha') {
      globalAlpha = Number(first)
      continue
    }
    if (
      name === 'fillRect' &&
      operation[1] === 0 &&
      operation[2] === 0 &&
      operation[3] === width &&
      operation[4] === height
    ) {
      return { alpha: globalAlpha, fillStyle }
    }
  }
  throw new Error('no full-canvas fillRect found')
}

function gradientStops(operations: Operation[], gradientId: number): string[] {
  return operations
    .filter(([name, id]) => name === 'addColorStop' && id === gradientId)
    .map((operation) => String(operation[3]))
}

function isOpaqueColor(color: string): boolean {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color)
  if (hex) {
    const digits = hex[1] ?? ''
    return digits.length < 8 || digits.slice(6).toLowerCase() === 'ff'
  }
  const rgba = /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)$/i.exec(color)
  if (rgba) {
    return Number(rgba[1]) === 1
  }
  return /^rgb\(/i.test(color)
}

const EXPECTED_IDS = [
  'aurora',
  'bokeh',
  'mesh',
  'waves',
  'dots',
  'stripes',
  'rays',
  'confetti'
]

describe('GALLERY_BACKGROUNDS', () => {
  it('exposes at least eight presets with unique ids', () => {
    expect(GALLERY_BACKGROUNDS.length).toBeGreaterThanOrEqual(8)
    const ids = GALLERY_BACKGROUNDS.map((preset) => preset.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of EXPECTED_IDS) {
      expect(ids).toContain(id)
    }
  })

  it('validates gallery ids and resolves unknown ids to the default preset', () => {
    expect(DEFAULT_GALLERY_ID).toBe('aurora')
    for (const preset of GALLERY_BACKGROUNDS) {
      expect(isGalleryBackgroundId(preset.id), preset.id).toBe(true)
    }
    for (const value of ['nope', '', undefined, null, 42, {}]) {
      expect(isGalleryBackgroundId(value)).toBe(false)
    }

    const fallback = getGalleryBackground('nope')
    expect(fallback.id).toBe(DEFAULT_GALLERY_ID)
    expect(getGalleryBackground(undefined).id).toBe(DEFAULT_GALLERY_ID)
    expect(getGalleryBackground('waves').id).toBe('waves')
    expect(getGalleryBackground('waves')).toBe(
      GALLERY_BACKGROUNDS.find((preset) => preset.id === 'waves')
    )
  })

  it('covers the whole canvas with an opaque base at both sizes', () => {
    for (const preset of GALLERY_BACKGROUNDS) {
      for (const [width, height] of [
        [100, 100],
        [400, 300]
      ] as const) {
        const context = createContext()
        preset.draw(context, width, height)
        const label = `${preset.id} at ${width}x${height}`
        const snapshot = stateAtFirstFullCanvasFill(context.operations, width, height)
        expect(snapshot.alpha, label).toBe(1)
        if (snapshot.fillStyle.startsWith('gradient:')) {
          const gradientId = Number(snapshot.fillStyle.slice('gradient:'.length))
          const stops = gradientStops(context.operations, gradientId)
          expect(stops.length, label).toBeGreaterThan(1)
          for (const stop of stops) {
            expect(isOpaqueColor(stop), `${label} stop ${stop}`).toBe(true)
          }
        } else {
          expect(isOpaqueColor(snapshot.fillStyle), `${label} ${snapshot.fillStyle}`).toBe(true)
        }
      }
    }
  })

  it('draws every preset at 100x100 and 400x300 without throwing', () => {
    for (const preset of GALLERY_BACKGROUNDS) {
      for (const [width, height] of [
        [100, 100],
        [400, 300]
      ] as const) {
        const context = createContext()
        expect(() => preset.draw(context, width, height), preset.id).not.toThrow()
        expect(context.operations.length, preset.id).toBeGreaterThan(0)
      }
    }
  })

  it('is deterministic and never uses Math.random', () => {
    const randomSpy = vi.spyOn(Math, 'random')
    try {
      for (const preset of GALLERY_BACKGROUNDS) {
        const first = createContext()
        preset.draw(first, 240, 180)
        const second = createContext()
        preset.draw(second, 240, 180)
        expect(second.operations, preset.id).toEqual(first.operations)
      }
      expect(randomSpy).not.toHaveBeenCalled()
    } finally {
      randomSpy.mockRestore()
    }
  })

  it('scales its drawing with the requested dimensions', () => {
    for (const preset of GALLERY_BACKGROUNDS) {
      const small = createContext()
      preset.draw(small, 100, 100)
      const large = createContext()
      preset.draw(large, 400, 300)
      expect(large.operations, preset.id).not.toEqual(small.operations)
    }
  })
})
