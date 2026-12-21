import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { paintBrushDot, paintBrushStroke } from '@/features/cutout/mask'
import { useBrushKeyboard, type BrushCursorPoint } from '@/features/editor/useBrushKeyboard'
import { createCanvas } from '@/lib/canvas'
import type { BrushMaskGeometry, MaskBrushState } from './types'

interface BrushMaskOverlayProps {
  geometry: BrushMaskGeometry
  frameWidth: number
  frameHeight: number
  brush: MaskBrushState
  onCommit: (data: Uint8Array) => void
  onSizeChange: (delta: number) => void
}

/** 在畫布上以筆刷塗抹局部遮罩；每次放開（或按 Enter）才寫回 store，成為一個 undo 步驟 */
export function BrushMaskOverlay({
  geometry,
  frameWidth,
  frameHeight,
  brush,
  onCommit,
  onSizeChange
}: BrushMaskOverlayProps) {
  const { t } = useTranslation()
  const displayRef = useRef<HTMLCanvasElement>(null)
  const scratchRef = useRef<HTMLCanvasElement | null>(null)
  const paintingRef = useRef(false)
  const dirtyRef = useRef(false)
  const lastPointRef = useRef<BrushCursorPoint | null>(null)

  const drawDisplay = useCallback(() => {
    const display = displayRef.current
    const scratch = scratchRef.current
    if (!display || !scratch) {
      return
    }
    if (display.width !== scratch.width || display.height !== scratch.height) {
      display.width = scratch.width
      display.height = scratch.height
    }
    const context = display.getContext('2d')
    if (!context) {
      return
    }
    context.clearRect(0, 0, display.width, display.height)
    context.drawImage(scratch, 0, 0)
    context.globalCompositeOperation = 'source-in'
    context.fillStyle = 'rgba(249, 115, 22, 0.45)'
    context.fillRect(0, 0, display.width, display.height)
    context.globalCompositeOperation = 'source-over'
  }, [])

  // 遮罩資料改變（切換遮罩、undo/redo、commit）時重建工作畫布
  useEffect(() => {
    const scratch = createCanvas(geometry.width, geometry.height)
    const context = scratch.getContext('2d')
    if (context && geometry.data.length > 0) {
      const image = context.createImageData(geometry.width, geometry.height)
      for (let index = 0; index < geometry.data.length; index += 1) {
        image.data[index * 4 + 3] = geometry.data[index] ?? 0
      }
      context.putImageData(image, 0, 0)
    }
    scratchRef.current = scratch
    lastPointRef.current = null
    drawDisplay()
  }, [geometry, drawDisplay])

  const paintAt = useCallback(
    (framePoint: BrushCursorPoint) => {
      const scratch = scratchRef.current
      if (!scratch) {
        return
      }
      const context = scratch.getContext('2d')
      if (!context) {
        return
      }

      const mode = brush.mode === 'add' ? 'restore' : 'erase'
      const radius = Math.max(1, brush.size / 2)
      context.save()
      // 畫面座標 → 遮罩點陣座標（比例不同時筆刷仍為圓形）
      context.scale(scratch.width / frameWidth, scratch.height / frameHeight)
      const previous = lastPointRef.current
      if (previous) {
        paintBrushStroke(context, previous, framePoint, radius, brush.hardness, mode)
      } else {
        paintBrushDot(context, framePoint, radius, brush.hardness, mode)
      }
      context.restore()

      lastPointRef.current = framePoint
      dirtyRef.current = true
      drawDisplay()
    },
    [brush.hardness, brush.mode, brush.size, frameWidth, frameHeight, drawDisplay]
  )

  const commit = useCallback(() => {
    const scratch = scratchRef.current
    if (!scratch || !dirtyRef.current) {
      return
    }
    const context = scratch.getContext('2d')
    if (!context) {
      return
    }
    const image = context.getImageData(0, 0, scratch.width, scratch.height)
    const data = new Uint8Array(scratch.width * scratch.height)
    for (let index = 0; index < data.length; index += 1) {
      data[index] = image.data[index * 4 + 3] ?? 0
    }
    dirtyRef.current = false
    onCommit(data)
  }, [onCommit])

  const stamp = useCallback(
    (point: BrushCursorPoint) => {
      lastPointRef.current = null
      paintAt(point)
      lastPointRef.current = null
      commit()
    },
    [paintAt, commit]
  )

  const { cursor, setCursor, handleKeyDown } = useBrushKeyboard({
    frameWidth,
    frameHeight,
    onStamp: stamp,
    onSizeChange
  })

  const pointFromPointer = (event: ReactPointerEvent<HTMLDivElement>): BrushCursorPoint => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  return (
    <div
      role="application"
      tabIndex={0}
      aria-label={t('masks.brushCanvas')}
      className="absolute inset-0 cursor-crosshair touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onKeyDown={handleKeyDown}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return
        }
        const point = pointFromPointer(event)
        setCursor(point)
        event.currentTarget.setPointerCapture(event.pointerId)
        paintingRef.current = true
        lastPointRef.current = null
        paintAt(point)
      }}
      onPointerMove={(event) => {
        const point = pointFromPointer(event)
        setCursor(point)
        if (paintingRef.current) {
          paintAt(point)
        }
      }}
      onPointerUp={() => {
        if (!paintingRef.current) {
          return
        }
        paintingRef.current = false
        lastPointRef.current = null
        commit()
      }}
      onPointerCancel={() => {
        if (!paintingRef.current) {
          return
        }
        paintingRef.current = false
        lastPointRef.current = null
        commit()
      }}
    >
      <canvas ref={displayRef} className="pointer-events-none h-full w-full" />
      <div
        className="pointer-events-none absolute rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
        style={{
          left: cursor.x - brush.size / 2,
          top: cursor.y - brush.size / 2,
          width: brush.size,
          height: brush.size
        }}
      />
    </div>
  )
}
