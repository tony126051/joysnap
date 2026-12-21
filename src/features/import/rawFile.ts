import LibRaw, { type LibRawSettings } from 'libraw-wasm'
import { canvasToBlob, createCanvas } from '@/lib/canvas'

export type RawDenoiseLevel = 'off' | 'light' | 'strong'

export interface DecodeRawOptions {
  denoise?: RawDenoiseLevel
}

export interface DecodedRaw {
  blob: Blob
  width: number
  height: number
}

/**
 * 以 LibRaw WASM 解碼 RAW（ARW／CR2／NEF／DNG…），輸出 sRGB PNG。
 * 解碼在套件內部的 Web Worker 執行，不會阻塞 UI。
 */
export async function decodeRawFile(
  file: File,
  options: DecodeRawOptions = {}
): Promise<DecodedRaw> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const decoder = new LibRaw()
  const denoise = options.denoise ?? 'off'

  const settings: LibRawSettings = {
    outputBps: 8,
    outputColor: 1, // sRGB
    useCameraWb: true,
    useCameraMatrix: 1,
    userQual: 3
  }
  if (denoise === 'light') {
    settings.fbddNoiserd = 1
  } else if (denoise === 'strong') {
    settings.fbddNoiserd = 2
  }

  try {
    await decoder.open(bytes, settings)

    const result = await decoder.imageData()
    if (!result) {
      throw new Error('RAW image could not be decoded')
    }

    const { width, height, colors, data } = result
    const rgba = new Uint8ClampedArray(width * height * 4)
    const is16Bit = data instanceof Uint16Array

    for (let index = 0; index < width * height; index += 1) {
      const source = index * colors
      const target = index * 4
      const read = (offset: number): number => {
        const value = data[offset] ?? 0
        return is16Bit ? value >> 8 : value
      }
      if (colors >= 3) {
        rgba[target] = read(source)
        rgba[target + 1] = read(source + 1)
        rgba[target + 2] = read(source + 2)
      } else {
        const value = read(source)
        rgba[target] = value
        rgba[target + 1] = value
        rgba[target + 2] = value
      }
      rgba[target + 3] = 255
    }

    const canvas = createCanvas(width, height)
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('Could not create the RAW image canvas')
    }
    const imageData = context.createImageData(width, height)
    imageData.data.set(rgba)
    context.putImageData(imageData, 0, 0)

    return { blob: await canvasToBlob(canvas, 'image/png'), width, height }
  } finally {
    decoder.dispose()
  }
}
