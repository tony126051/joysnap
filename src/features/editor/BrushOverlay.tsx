import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { paintBrushDot, paintBrushStroke } from '@/features/cutout/mask'
import { frameToImagePoint, type ImagePlacement } from './transform'
import { useBrushKeyboard, type BrushCursorPoint } from './useBrushKeyboard'

interface BrushOverlayProps {
  frameWidth: number
  frameHeight: number
  placement: ImagePlacement
  sourceWidth: number
  sourceHeight: number
  brushSize: number
  brushHardness: number
  brushMode: 'restore' | 'erase'
  getBaseMask: () => HTMLCanvasElement | null
  getProcessedMask: () => HTMLCanvasElement | null
  onMaskChange: () => void
  onCommit: () => void
  onSizeChange: (delta: number) => void
}

export function BrushOverlay({
  frameWidth,
  frameHeight,
  placement,
  sourceWidth,
  sourceHeight,
  brushSize,
  brushHardness,
  brushMode,
  getBaseMask,
  getProcessedMask,
  onMaskChange,
  onCommit,
  onSizeChange
}: BrushOverlayProps) {
  const { t } = useTranslation()
  const paintingRef = useRef(false)
  const lastPointRef = useRef<BrushCursorPoint | null>(null)

  const toMaskPoint = (point: BrushCursorPoint): BrushCursorPoint | null => {
    const mask = getBaseMask()
    if (!mask) {
      return null
    }
    const imagePoint = frameToImagePoint(point, placement, sourceWidth, sourceHeight)
    return {
      x: (imagePoint.x / sourceWidth) * mask.width,
      y: (imagePoint.y / sourceHeight) * mask.height
    }
  }

  const paintTo = (point: BrushCursorPoint): void => {
    const base = getBaseMask()
    const processed = getProcessedMask()
    if (!base || !processed) {
      return
    }
    const baseContext = base.getContext('2d')
    const processedContext = processed.getContext('2d')
    if (!baseContext || !processedContext) {
      return
    }

    const radius = Math.max(1, (brushSize / 2) * (base.width / placement.width))
    const previous = lastPointRef.current
    if (previous) {
      paintBrushStroke(baseContext, previous, point, radius, brushHardness, brushMode)
      paintBrushStroke(processedContext, previous, point, radius, brushHardness, brushMode)
    } else {
      paintBrushDot(baseContext, point, radius, brushHardness, brushMode)
      paintBrushDot(processedContext, point, radius, brushHardness, brushMode)
    }
    lastPointRef.current = point
    onMaskChange()
  }

  const stamp = (framePoint: BrushCursorPoint): void => {
    const maskPoint = toMaskPoint(framePoint)
    if (!maskPoint) {
      return
    }
    lastPointRef.current = null
    paintTo(maskPoint)
    lastPointRef.current = null
    onCommit()
  }

  const { cursor, setCursor, handleKeyDown } = useBrushKeyboard({
    frameWidth,
    frameHeight,
    enabled: true,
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
      aria-label={t('editor.brushCanvas')}
      className="absolute inset-0 cursor-crosshair touch-none focus-visible:ring-2 focus-visible:ring-ring focus:outline-none"
      onKeyDown={handleKeyDown}
      onPointerDown={(event) => {
        const framePoint = pointFromPointer(event)
        setCursor(framePoint)
        const maskPoint = toMaskPoint(framePoint)
        if (!maskPoint) {
          return
        }
        event.currentTarget.setPointerCapture(event.pointerId)
        paintingRef.current = true
        lastPointRef.current = null
        paintTo(maskPoint)
      }}
      onPointerMove={(event) => {
        const framePoint = pointFromPointer(event)
        setCursor(framePoint)
        if (!paintingRef.current) {
          return
        }
        const maskPoint = toMaskPoint(framePoint)
        if (maskPoint) {
          paintTo(maskPoint)
        }
      }}
      onPointerUp={() => {
        if (!paintingRef.current) {
          return
        }
        paintingRef.current = false
        lastPointRef.current = null
        onCommit()
      }}
      onPointerCancel={() => {
        if (!paintingRef.current) {
          return
        }
        paintingRef.current = false
        lastPointRef.current = null
        onCommit()
      }}
    >
      <div
        className="pointer-events-none absolute rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
        style={{
          left: cursor.x - brushSize / 2,
          top: cursor.y - brushSize / 2,
          width: brushSize,
          height: brushSize
        }}
      />
    </div>
  )
}
