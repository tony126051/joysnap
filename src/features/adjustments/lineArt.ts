/**
 * 線條化：Sobel 邊緣轉為白底黑線；strength 控制與原圖的混合比例（100 = 純線稿）。
 * 純像素運算，方便單元測試。
 */
export function lineArtize(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const pixelCount = width * height
  const gray = new Uint8ClampedArray(pixelCount)

  for (let index = 0; index < pixelCount; index += 1) {
    const offset = index * 4
    gray[index] = Math.round(
      0.299 * (data[offset] ?? 0) +
        0.587 * (data[offset + 1] ?? 0) +
        0.114 * (data[offset + 2] ?? 0)
    )
  }

  const output = new Uint8ClampedArray(data)
  const grayAt = (x: number, y: number): number => gray[y * width + x] ?? 0

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      let lineValue = 255

      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
        const topLeft = grayAt(x - 1, y - 1)
        const top = grayAt(x, y - 1)
        const topRight = grayAt(x + 1, y - 1)
        const left = grayAt(x - 1, y)
        const right = grayAt(x + 1, y)
        const bottomLeft = grayAt(x - 1, y + 1)
        const bottom = grayAt(x, y + 1)
        const bottomRight = grayAt(x + 1, y + 1)

        const gx = -topLeft - 2 * left - bottomLeft + topRight + 2 * right + bottomRight
        const gy = -topLeft - 2 * top - topRight + bottomLeft + 2 * bottom + bottomRight
        const edge = Math.hypot(gx, gy)
        const ink = Math.min(1, Math.max(0, (edge - 24) / 96))
        lineValue = 255 - ink * 230
      }

      for (let channel = 0; channel < 3; channel += 1) {
        const value = data[offset + channel] ?? 0
        output[offset + channel] = Math.round(value + (lineValue - value) * amount)
      }
    }
  }

  imageData.data.set(output)
  return imageData
}
