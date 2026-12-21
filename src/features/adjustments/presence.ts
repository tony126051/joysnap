import { clampByte } from '@/lib/math'

/** 自然飽和度：低飽和像素加強更多，避免已鮮豔的顏色過度溢出 */
export function applyVibrance(imageData: ImageData, vibrance: number): ImageData {
  if (vibrance === 0) {
    return imageData
  }

  const amount = vibrance / 100
  const { data } = imageData
  for (let offset = 0; offset < data.length; offset += 4) {
    const red = data[offset]!
    const green = data[offset + 1]!
    const blue = data[offset + 2]!
    const max = Math.max(red, green, blue)
    const min = Math.min(red, green, blue)
    const saturation = max === 0 ? 0 : (max - min) / max
    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
    const boost = amount * (1 - saturation) * 0.6

    data[offset] = clampByte(red + (red - luminance) * boost)
    data[offset + 1] = clampByte(green + (green - luminance) * boost)
    data[offset + 2] = clampByte(blue + (blue - luminance) * boost)
  }

  return imageData
}

/** 去朦朧：提高對比與黑點；負值改為加上霧感 */
export function applyDehaze(imageData: ImageData, dehaze: number): ImageData {
  if (dehaze === 0) {
    return imageData
  }

  const amount = dehaze / 100
  const gain = 1 + 0.4 * Math.max(0, amount)
  const blackPoint = 24 * Math.max(0, amount)
  const haze = Math.max(0, -amount) * 0.5
  const { data } = imageData

  for (let offset = 0; offset < data.length; offset += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      const value = data[offset + channel]!
      const cleared = (value - blackPoint) * gain
      const hazed = value + (210 - value) * haze
      data[offset + channel] = clampByte(amount >= 0 ? cleared : hazed)
    }
  }

  return imageData
}
