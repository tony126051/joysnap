/** O(n) 可分離盒狀模糊（邊界以邊緣像素延伸） */
export function boxBlur(
  input: Float32Array,
  width: number,
  height: number,
  radius: number
): Float32Array {
  const window = radius * 2 + 1
  const horizontal = new Float32Array(input.length)

  for (let y = 0; y < height; y += 1) {
    const row = y * width
    let sum = 0
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += input[row + Math.min(width - 1, Math.max(0, offset))]!
    }
    for (let x = 0; x < width; x += 1) {
      horizontal[row + x] = sum / window
      sum += input[row + Math.min(width - 1, x + radius + 1)]!
      sum -= input[row + Math.max(0, x - radius)]!
    }
  }

  const output = new Float32Array(input.length)
  for (let x = 0; x < width; x += 1) {
    let sum = 0
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += horizontal[Math.min(height - 1, Math.max(0, offset)) * width + x]!
    }
    for (let y = 0; y < height; y += 1) {
      output[y * width + x] = sum / window
      sum += horizontal[Math.min(height - 1, y + radius + 1) * width + x]!
      sum -= horizontal[Math.max(0, y - radius) * width + x]!
    }
  }
  return output
}
