import { describe, expect, it, vi } from 'vitest'
import {
  computeFrameSize,
  computePlacement,
  DEFAULT_CROP,
  drawCrop,
  frameToImagePoint
} from './transform'

describe('computeFrameSize', () => {
  it('fits a square frame inside the container', () => {
    expect(computeFrameSize({ containerWidth: 500, containerHeight: 400, aspect: '1:1' })).toEqual({
      width: 400,
      height: 400
    })
  })

  it('fits a wide frame', () => {
    expect(computeFrameSize({ containerWidth: 500, containerHeight: 400, aspect: '16:9' })).toEqual(
      { width: 500, height: 281 }
    )
  })

  it('fits a portrait frame', () => {
    expect(computeFrameSize({ containerWidth: 500, containerHeight: 400, aspect: '4:5' })).toEqual({
      width: 320,
      height: 400
    })
  })

  it('returns zero for empty containers', () => {
    expect(computeFrameSize({ containerWidth: 0, containerHeight: 400, aspect: '1:1' })).toEqual({
      width: 0,
      height: 0
    })
  })
})

describe('computePlacement', () => {
  it('covers the frame and centers the image', () => {
    const placement = computePlacement({
      imageWidth: 800,
      imageHeight: 600,
      frameWidth: 400,
      frameHeight: 400,
      crop: DEFAULT_CROP
    })

    expect(placement.width).toBeCloseTo(533.333, 2)
    expect(placement.height).toBeCloseTo(400)
    expect(placement.x).toBe(200)
    expect(placement.y).toBe(200)
    expect(placement.rotation).toBe(0)
    expect(placement.scaleX).toBe(1)
    expect(placement.scaleY).toBe(1)
  })

  it('applies normalized offsets, rotation, quarter turns and flips', () => {
    const placement = computePlacement({
      imageWidth: 100,
      imageHeight: 100,
      frameWidth: 200,
      frameHeight: 100,
      crop: {
        ...DEFAULT_CROP,
        offsetX: 0.1,
        offsetY: -0.2,
        rotation: 10,
        quarterTurns: 1,
        flipH: true
      }
    })

    expect(placement.x).toBeCloseTo(120)
    expect(placement.y).toBeCloseTo(30)
    expect(placement.rotation).toBe(100)
    expect(placement.scaleX).toBe(-1)
    expect(placement.scaleY).toBe(1)

    // 旋轉後的可視外接框仍須覆蓋整個裁切框
    const radians = (placement.rotation * Math.PI) / 180
    const bboxWidth =
      Math.abs(placement.width * Math.cos(radians)) + Math.abs(placement.height * Math.sin(radians))
    const bboxHeight =
      Math.abs(placement.width * Math.sin(radians)) + Math.abs(placement.height * Math.cos(radians))
    expect(bboxWidth).toBeGreaterThanOrEqual(200 - 1e-6)
    expect(bboxHeight).toBeGreaterThanOrEqual(100 - 1e-6)
  })

  it('covers the frame when a wide image is rotated 90°', () => {
    const placement = computePlacement({
      imageWidth: 200,
      imageHeight: 100,
      frameWidth: 300,
      frameHeight: 100,
      crop: { ...DEFAULT_CROP, quarterTurns: 1 }
    })

    expect(placement.width).toBeCloseTo(600)
    expect(placement.height).toBeCloseTo(300)
  })

  it('covers the frame at a diagonal rotation', () => {
    const placement = computePlacement({
      imageWidth: 200,
      imageHeight: 100,
      frameWidth: 300,
      frameHeight: 100,
      crop: { ...DEFAULT_CROP, rotation: 45 }
    })

    // max((300·cos45 + 100·sin45)/200, (300·sin45 + 100·cos45)/100) = 2√2
    expect(placement.width).toBeCloseTo(200 * 2 * Math.SQRT2)
    expect(placement.height).toBeCloseTo(100 * 2 * Math.SQRT2)
  })

  it('falls back to scale 1 for zero-sized images', () => {
    const placement = computePlacement({
      imageWidth: 0,
      imageHeight: 100,
      frameWidth: 200,
      frameHeight: 100,
      crop: DEFAULT_CROP
    })

    expect(placement.width).toBe(0)
    expect(placement.height).toBe(100)
  })

  it('scales with the user zoom factor', () => {
    const placement = computePlacement({
      imageWidth: 400,
      imageHeight: 400,
      frameWidth: 200,
      frameHeight: 200,
      crop: { ...DEFAULT_CROP, scale: 2 }
    })

    expect(placement.width).toBeCloseTo(400)
    expect(placement.height).toBeCloseTo(400)
  })
})

describe('frameToImagePoint', () => {
  it('maps the frame center back to the image center', () => {
    const placement = computePlacement({
      imageWidth: 800,
      imageHeight: 600,
      frameWidth: 400,
      frameHeight: 400,
      crop: DEFAULT_CROP
    })

    expect(frameToImagePoint({ x: 200, y: 200 }, placement, 800, 600)).toEqual({
      x: 400,
      y: 300
    })
  })

  it('inverts normalized offsets, rotation, quarter turns and flips', () => {
    const crop = {
      ...DEFAULT_CROP,
      offsetX: 0.1,
      offsetY: -0.2,
      rotation: 10,
      quarterTurns: 1,
      flipH: true
    }
    const placement = computePlacement({
      imageWidth: 100,
      imageHeight: 100,
      frameWidth: 200,
      frameHeight: 100,
      crop
    })

    const center = frameToImagePoint({ x: placement.x, y: placement.y }, placement, 100, 100)
    expect(center.x).toBeCloseTo(50)
    expect(center.y).toBeCloseTo(50)
  })
})

describe('drawCrop', () => {
  it('draws the image with the placement transform', () => {
    const context = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      drawImage: vi.fn()
    } as unknown as CanvasRenderingContext2D

    drawCrop(context, { width: 100, height: 100 } as ImageBitmap, DEFAULT_CROP, 200, 200)

    expect(context.translate).toHaveBeenCalled()
    expect(context.drawImage).toHaveBeenCalled()
  })
})
