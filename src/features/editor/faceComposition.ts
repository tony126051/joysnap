export type CompositionHint =
  | 'wellCentered'
  | 'tooSmall'
  | 'tooLarge'
  | 'offCenterLeft'
  | 'offCenterRight'
  | 'offCenterUp'
  | 'offCenterDown'

export interface NormalizedBox {
  x: number
  y: number
  width: number
  height: number
}

export interface FaceComposition {
  found: boolean
  /** 正規化 (0..1) 的臉部候選框；找不到時為 null */
  box: NormalizedBox | null
  /** 相對畫面中心的偏移，-0.5..0.5 */
  centerOffsetX: number
  centerOffsetY: number
  /** 候選框寬度占畫面寬度的比例 */
  faceRatio: number
  hints: CompositionHint[]
}

export interface TestFaceRect {
  x: number
  y: number
  w: number
  h: number
}

/** 供單元測試使用的決定性合成圖：藍色背景＋可選膚色矩形 */
export function createCompositionTestImage(
  width: number,
  height: number,
  face: TestFaceRect | null
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const inside =
        face !== null && x >= face.x && x < face.x + face.w && y >= face.y && y < face.y + face.h
      data[offset] = inside ? 205 : 60
      data[offset + 1] = inside ? 155 : 90
      data[offset + 2] = inside ? 125 : 160
      data[offset + 3] = 255
    }
  }
  return { data, width, height } as ImageData
}

function isSkin(r: number, g: number, b: number): boolean {
  const luma = 0.299 * r + 0.587 * g + 0.114 * b
  if (luma < 50) {
    return false
  }
  const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b
  const cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b
  return cr >= 133 && cr <= 177 && cb >= 77 && cb <= 127
}

/**
 * 純本機、無模型的臉部構圖啟發式：以 YCbCr 膚色遮罩找最大連通區，
 * 估計臉部比例與置中偏移，提供大頭貼安全區提示。
 * MediaPipe 等模型方案列為未來 Human gate；本函式不改變影像像素。
 */
export function analyzeFaceComposition(image: ImageData): FaceComposition {
  const empty: FaceComposition = {
    found: false,
    box: null,
    centerOffsetX: 0,
    centerOffsetY: 0,
    faceRatio: 0,
    hints: []
  }
  const { width, height, data } = image
  if (width < 8 || height < 8) {
    return empty
  }

  const size = width * height
  const skin = new Uint8Array(size)
  for (let index = 0; index < size; index += 1) {
    const offset = index * 4
    skin[index] = isSkin(data[offset] ?? 0, data[offset + 1] ?? 0, data[offset + 2] ?? 0) ? 1 : 0
  }

  const visited = new Uint8Array(size)
  const stack = new Int32Array(size)
  const minArea = Math.max(16, Math.round(size * 0.008))
  let bestArea = 0
  let bestMinX = 0
  let bestMinY = 0
  let bestMaxX = 0
  let bestMaxY = 0

  for (let start = 0; start < size; start += 1) {
    if (skin[start] !== 1 || visited[start] === 1) {
      continue
    }
    let top = 0
    stack[top++] = start
    visited[start] = 1
    let area = 0
    let minX = width
    let minY = height
    let maxX = 0
    let maxY = 0

    while (top > 0) {
      const index = stack[--top]!
      const x = index % width
      const y = (index - x) / width
      area += 1
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y

      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) {
            continue
          }
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) {
            continue
          }
          const neighbor = ny * width + nx
          if (skin[neighbor] === 1 && visited[neighbor] === 0) {
            visited[neighbor] = 1
            stack[top++] = neighbor
          }
        }
      }
    }

    const boxWidth = maxX - minX + 1
    const boxHeight = maxY - minY + 1
    const aspect = boxWidth / Math.max(1, boxHeight)
    if (area >= minArea && boxWidth >= 6 && boxHeight >= 6 && aspect >= 0.4 && aspect <= 2.2 && area > bestArea) {
      bestArea = area
      bestMinX = minX
      bestMinY = minY
      bestMaxX = maxX
      bestMaxY = maxY
    }
  }

  if (bestArea === 0) {
    return empty
  }

  const box: NormalizedBox = {
    x: bestMinX / width,
    y: bestMinY / height,
    width: (bestMaxX - bestMinX + 1) / width,
    height: (bestMaxY - bestMinY + 1) / height
  }
  const centerX = box.x + box.width / 2
  const centerY = box.y + box.height / 2
  const centerOffsetX = centerX - 0.5
  const centerOffsetY = centerY - 0.5
  const faceRatio = box.width
  const hints: CompositionHint[] = []

  if (faceRatio < 0.22) {
    hints.push('tooSmall')
  } else if (faceRatio > 0.62) {
    hints.push('tooLarge')
  }
  if (centerOffsetX < -0.08) hints.push('offCenterLeft')
  else if (centerOffsetX > 0.08) hints.push('offCenterRight')
  if (centerOffsetY < -0.08) hints.push('offCenterUp')
  else if (centerOffsetY > 0.08) hints.push('offCenterDown')
  if (hints.length === 0) {
    hints.push('wellCentered')
  }

  return { found: true, box, centerOffsetX, centerOffsetY, faceRatio, hints }
}
