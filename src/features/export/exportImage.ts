import { drawBackground, drawForeground } from '@/features/background/render'
import type { BackgroundState } from '@/features/background/types'
import type { Adjustments } from '@/features/adjustments/types'
import { loadMaskCanvas, processMask } from '@/features/cutout/mask'
import type { CutoutState, MaskSnapshot } from '@/features/cutout/types'
import type { CropState } from '@/features/editor/transform'
import type { LoadedImage } from '@/features/import/imageFile'
import { drawTemplate } from '@/features/templates/render'
import type { TemplateState } from '@/features/templates/types'
import { canvasToBlob, createCanvas } from '@/lib/canvas'
import { MIME_BY_FORMAT, type ExportSettings } from './presets'

export const MIN_EXPORT_SIZE = 64
export const MAX_EXPORT_SIZE = 4096

export interface ExportInput {
  source: LoadedImage
  crop: CropState
  mask: MaskSnapshot | null
  cutout: CutoutState
  background: BackgroundState
  backgroundImage: ImageBitmap | null
  adjustments: Adjustments
  template: TemplateState
}

export function buildExportFileName(date: Date, extension: string): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes())
  ].join('')
  return `joysnap-${stamp}.${extension}`
}

export function assertExportSize(width: number, height: number): void {
  const valid = (value: number): boolean =>
    Number.isInteger(value) && value >= MIN_EXPORT_SIZE && value <= MAX_EXPORT_SIZE
  if (!valid(width) || !valid(height)) {
    throw new Error(`匯出尺寸必須介於 ${MIN_EXPORT_SIZE}–${MAX_EXPORT_SIZE} px`)
  }
}

/**
 * 依裁切、去背遮罩與背景設定輸出最終影像。
 * 與編輯器預覽共用 drawBackground／drawForeground，確保所見即所得。
 * 圓形輸出固定為透明 PNG；JPEG 會先填白色底。
 */
export async function renderExportImage(
  input: ExportInput,
  settings: ExportSettings
): Promise<Blob> {
  assertExportSize(settings.width, settings.height)
  const { source, crop, mask, cutout, background, backgroundImage, adjustments, template } = input
  const { width, height } = settings

  const canvas = createCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('無法建立匯出畫布')
  }

  const format = settings.circular ? 'png' : settings.format
  const mimeType = MIME_BY_FORMAT[format]

  let maskCanvas: HTMLCanvasElement | null = null
  if (cutout.enabled && mask) {
    maskCanvas = processMask(await loadMaskCanvas(mask), cutout.feather, cutout.edgeShift)
  }

  if (format === 'jpeg') {
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
  }

  context.save()
  if (settings.circular) {
    context.beginPath()
    context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2)
    context.clip()
  }
  drawBackground(context, {
    source,
    crop,
    background,
    backgroundImage,
    cutoutEnabled: cutout.enabled,
    width,
    height
  })
  drawForeground(context, {
    source,
    crop,
    mask: maskCanvas,
    cutoutEnabled: cutout.enabled,
    adjustments,
    width,
    height
  })
  drawTemplate(context, { ...template, width, height })
  context.restore()

  return canvasToBlob(canvas, mimeType, settings.quality)
}
