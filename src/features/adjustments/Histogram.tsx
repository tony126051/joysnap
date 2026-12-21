import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useEditorStore } from '@/stores/editorStore'

const BINS = 64
const SAMPLE_SIZE = 128

/** 來源影像的亮度直方圖（目前不反映編輯結果） */
export function Histogram() {
  const { t } = useTranslation()
  const source = useEditorStore((state) => state.source)

  const bins = useMemo(() => {
    const result = new Array<number>(BINS).fill(0)
    if (!source) {
      return result
    }
    const scale = Math.min(1, SAMPLE_SIZE / Math.max(source.bitmap.width, source.bitmap.height))
    const width = Math.max(1, Math.round(source.bitmap.width * scale))
    const height = Math.max(1, Math.round(source.bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) {
      return result
    }
    context.drawImage(source.bitmap, 0, 0, width, height)
    const { data } = context.getImageData(0, 0, width, height)
    for (let offset = 0; offset < data.length; offset += 4) {
      const luma =
        0.2126 * (data[offset] ?? 0) +
        0.7152 * (data[offset + 1] ?? 0) +
        0.0722 * (data[offset + 2] ?? 0)
      const bin = Math.min(BINS - 1, Math.floor((luma / 256) * BINS))
      result[bin] = (result[bin] ?? 0) + 1
    }
    return result
  }, [source])

  if (!source) {
    return null
  }

  const max = Math.max(...bins, 1)

  return (
    <div
      role="img"
      aria-label={t('adjust.histogram')}
      className="flex h-16 items-end gap-px rounded-md border bg-muted/30 p-1"
    >
      {bins.map((value, index) => (
        <div
          key={index}
          className="flex-1 rounded-t-sm bg-foreground/60"
          style={{ height: `${Math.max(2, (value / max) * 100)}%` }}
        />
      ))}
    </div>
  )
}
