import { describe, expect, it, vi } from 'vitest'
import { GALLERY_BACKGROUNDS } from './gallery'

type Operation = [string, ...unknown[]]

function createContext() {
  const operations: Operation[] = []
  const gradient = {
    addColorStop: (offset: number, color: string) => {
      operations.push(['addColorStop', offset, color])
    }
  }
  const record =
    (name: string) =>
    (...args: unknown[]): void => {
      operations.push([name, ...args])
    }
  const context = {
    operations,
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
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
    ellipse: vi.fn(record('ellipse')),
    fill: vi.fn(record('fill')),
    stroke: vi.fn(record('stroke')),
    fillRect: vi.fn(record('fillRect')),
    clearRect: vi.fn(record('clearRect')),
    createLinearGradient: vi.fn((...args: unknown[]) => {
      operations.push(['createLinearGradient', ...args])
      return gradient
    }),
    createRadialGradient: vi.fn((...args: unknown[]) => {
      operations.push(['createRadialGradient', ...args])
      return gradient
    })
  }
  return context as unknown as CanvasRenderingContext2D & { operations: Operation[] }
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

  it('covers the whole canvas with an opaque base at both sizes', () => {
    for (const preset of GALLERY_BACKGROUNDS) {
      for (const [width, height] of [
        [100, 100],
        [400, 300]
      ] as const) {
        const context = createContext()
        preset.draw(context, width, height)
        const fills = context.operations.filter(
          ([name, x, y, w, h]) => name === 'fillRect' && x === 0 && y === 0 && w === width && h === height
        )
        expect(fills.length, `${preset.id} at ${width}x${height}`).toBeGreaterThan(0)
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
