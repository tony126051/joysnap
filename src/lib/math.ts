export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)))
}

/** 決定性的 2D 雜訊（0..1），供顆粒與故障效果使用 */
export function hashNoise(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0
  h = (h ^ (h >>> 13)) * 1274126177
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}
