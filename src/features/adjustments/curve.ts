import { clampByte } from '@/lib/math'

export interface CurvePoint {
  x: number
  y: number
}

export type CurveChannel = 'rgb' | 'red' | 'green' | 'blue'

export type CurveState = Record<CurveChannel, CurvePoint[]>

const IDENTITY: CurvePoint[] = [
  { x: 0, y: 0 },
  { x: 255, y: 255 }
]

export const DEFAULT_CURVE: CurveState = {
  rgb: IDENTITY,
  red: IDENTITY,
  green: IDENTITY,
  blue: IDENTITY
}

export function isIdentityCurve(points: CurvePoint[]): boolean {
  return (
    points.length === 2 &&
    points[0]?.x === 0 &&
    points[0]?.y === 0 &&
    points[1]?.x === 255 &&
    points[1]?.y === 255
  )
}

export function buildCurveLut(points: CurvePoint[]): Uint8ClampedArray {
  const sorted = [...points].sort((a, b) => a.x - b.x)
  const lut = new Uint8ClampedArray(256)
  if (sorted.length < 2) {
    for (let index = 0; index < 256; index += 1) {
      lut[index] = index
    }
    return lut
  }

  for (let index = 0; index < 256; index += 1) {
    let segment = 0
    while (segment < sorted.length - 2 && (sorted[segment + 1]?.x ?? 255) < index) {
      segment += 1
    }
    const start = sorted[segment] ?? { x: 0, y: 0 }
    const end = sorted[segment + 1] ?? { x: 255, y: 255 }
    const span = end.x - start.x
    const progress = span === 0 ? 0 : Math.min(1, Math.max(0, (index - start.x) / span))
    lut[index] = clampByte(start.y + (end.y - start.y) * progress)
  }

  return lut
}

export function applyCurve(imageData: ImageData, curve: CurveState): ImageData {
  if (
    isIdentityCurve(curve.rgb) &&
    isIdentityCurve(curve.red) &&
    isIdentityCurve(curve.green) &&
    isIdentityCurve(curve.blue)
  ) {
    return imageData
  }

  const master = buildCurveLut(curve.rgb)
  const red = buildCurveLut(curve.red)
  const green = buildCurveLut(curve.green)
  const blue = buildCurveLut(curve.blue)
  const { data } = imageData

  for (let offset = 0; offset < data.length; offset += 4) {
    data[offset] = red[master[data[offset]!]!]!
    data[offset + 1] = green[master[data[offset + 1]!]!]!
    data[offset + 2] = blue[master[data[offset + 2]!]!]!
  }

  return imageData
}
