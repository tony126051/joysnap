import { clampByte, hashNoise } from '@/lib/math'

function smoothstep(edge0: number, edge1: number, value: number): number {
  const x = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return x * x * (3 - 2 * x)
}

/** 復古底片：sepia + 暗角 + 顆粒 */
export function vintage(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const output = new Uint8ClampedArray(data)
  const centerX = width / 2
  const centerY = height / 2
  const maxDistance = Math.hypot(centerX, centerY) || 1

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const red = data[offset]!
      const green = data[offset + 1]!
      const blue = data[offset + 2]!

      const sepiaRed = 0.393 * red + 0.769 * green + 0.189 * blue
      const sepiaGreen = 0.349 * red + 0.686 * green + 0.168 * blue
      const sepiaBlue = 0.272 * red + 0.534 * green + 0.131 * blue

      const distance = Math.hypot(x - centerX, y - centerY) / maxDistance
      const vignette = 1 - 0.5 * smoothstep(0.4, 1, distance)
      const grain = (hashNoise(x, y) - 0.5) * 28

      output[offset] = clampByte(red + (sepiaRed * vignette + grain - red) * amount)
      output[offset + 1] = clampByte(green + (sepiaGreen * vignette + grain - green) * amount)
      output[offset + 2] = clampByte(blue + (sepiaBlue * vignette + grain - blue) * amount)
    }
  }

  imageData.data.set(output)
  return imageData
}
