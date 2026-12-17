export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('影像編碼失敗'))
        }
      },
      type,
      quality
    )
  })
}

export function imageBitmapToDataUrl(image: ImageBitmap): string | null {
  const canvas = createCanvas(image.width, image.height)
  const context = canvas.getContext('2d')
  if (!context) {
    return null
  }
  context.drawImage(image, 0, 0)
  return canvas.toDataURL('image/png')
}
