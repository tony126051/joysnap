import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent
} from 'react'
import { Layer, Line, Rect, Shape, Stage } from 'react-konva'
import type Konva from 'konva'
import { DEFAULT_ADJUSTMENTS, resolveAdjustments } from '@/features/adjustments/types'
import { drawBackground, drawForeground } from '@/features/background/render'
import {
  loadMaskCanvas,
  paintBrushDot,
  paintBrushStroke,
  processMask
} from '@/features/cutout/mask'
import { createCanvas } from '@/lib/canvas'
import { useTranslation } from 'react-i18next'
import { useEditorStore, pauseHistory, resumeHistory } from '@/stores/editorStore'
import { computeFrameSize, computePlacement, DEFAULT_CROP, frameToImagePoint } from './transform'
import { useElementSize } from './useElementSize'

interface CropStageProps {
  compare: boolean
}

type CanvasShapeProps = Omit<ComponentProps<typeof Shape>, 'sceneFunc'> & {
  canvas: HTMLCanvasElement
}

function CanvasShape({ canvas, ...props }: CanvasShapeProps) {
  return (
    <Shape
      {...props}
      sceneFunc={(context) => {
        context.drawImage(canvas, 0, 0)
      }}
    />
  )
}

export function CropStage({ compare }: CropStageProps) {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const size = useElementSize(containerRef)
  const source = useEditorStore((state) => state.source)
  const crop = useEditorStore((state) => state.crop)
  const maskSnapshot = useEditorStore((state) => state.mask)
  const cutout = useEditorStore((state) => state.cutout)
  const background = useEditorStore((state) => state.background)
  const backgroundImage = useEditorStore((state) => state.backgroundImage)
  const brush = useEditorStore((state) => state.brush)
  const adjustments = useEditorStore((state) => state.adjustments)
  const filterId = useEditorStore((state) => state.filterId)
  const setOffset = useEditorStore((state) => state.setOffset)
  const setScale = useEditorStore((state) => state.setScale)
  const setMask = useEditorStore((state) => state.setMask)

  const foregroundLayerRef = useRef<Konva.Layer>(null)
  const baseMaskRef = useRef<HTMLCanvasElement | null>(null)
  const processedMaskRef = useRef<HTMLCanvasElement | null>(null)
  const paintingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const wheelTimer = useRef<number | null>(null)

  const frame = computeFrameSize({
    containerWidth: size.width - 48,
    containerHeight: size.height - 48,
    aspect: crop.aspect
  })
  const frameWidth = Math.max(frame.width, 1)
  const frameHeight = Math.max(frame.height, 1)

  useEffect(() => {
    return () => {
      if (wheelTimer.current !== null) {
        window.clearTimeout(wheelTimer.current)
      }
    }
  }, [])

  const backgroundCanvas = useMemo(() => {
    if (!source) {
      return null
    }
    const canvas = createCanvas(frameWidth, frameHeight)
    const context = canvas.getContext('2d')
    if (!context) {
      return null
    }
    drawBackground(context, {
      source,
      crop: compare ? { ...DEFAULT_CROP, aspect: crop.aspect } : crop,
      background,
      backgroundImage,
      cutoutEnabled: cutout.enabled && !compare,
      width: frameWidth,
      height: frameHeight
    })
    return canvas
  }, [source, crop, compare, background, backgroundImage, cutout.enabled, frameWidth, frameHeight])

  const foregroundCanvas = useMemo(
    () => createCanvas(frameWidth, frameHeight),
    [frameWidth, frameHeight]
  )

  const drawForegroundNow = useCallback(() => {
    if (!source) {
      return
    }
    const context = foregroundCanvas.getContext('2d')
    if (!context) {
      return
    }
    context.clearRect(0, 0, foregroundCanvas.width, foregroundCanvas.height)
    drawForeground(context, {
      source,
      crop: compare ? { ...DEFAULT_CROP, aspect: crop.aspect } : crop,
      mask: cutout.enabled && !compare ? processedMaskRef.current : null,
      cutoutEnabled: cutout.enabled && !compare,
      adjustments: compare ? DEFAULT_ADJUSTMENTS : resolveAdjustments(filterId, adjustments),
      width: foregroundCanvas.width,
      height: foregroundCanvas.height
    })
    foregroundLayerRef.current?.batchDraw()
  }, [source, foregroundCanvas, compare, crop, cutout.enabled, adjustments, filterId])

  const drawForegroundRef = useRef(drawForegroundNow)

  useEffect(() => {
    drawForegroundRef.current = drawForegroundNow
  }, [drawForegroundNow])

  useEffect(() => {
    drawForegroundNow()
  }, [drawForegroundNow])

  useEffect(() => {
    let cancelled = false
    if (!maskSnapshot) {
      baseMaskRef.current = null
      processedMaskRef.current = null
      drawForegroundRef.current()
      return
    }
    void loadMaskCanvas(maskSnapshot)
      .then((base) => {
        if (cancelled) {
          return
        }
        baseMaskRef.current = base
        processedMaskRef.current = processMask(base, cutout.feather, cutout.edgeShift)
        drawForegroundRef.current()
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [maskSnapshot, cutout.feather, cutout.edgeShift])

  if (!source) {
    return (
      <div
        ref={containerRef}
        className="flex h-full w-full items-center justify-center text-muted-foreground"
      >
        <p className="text-sm">{t('editor.noPhoto')}</p>
      </div>
    )
  }

  const effectiveCrop = compare ? { ...DEFAULT_CROP, aspect: crop.aspect } : crop
  const placement = computePlacement({
    imageWidth: source.bitmap.width,
    imageHeight: source.bitmap.height,
    frameWidth,
    frameHeight,
    crop: effectiveCrop
  })
  const circleSize = Math.min(frame.width, frame.height)

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>): void => {
    if (compare) {
      return
    }
    pauseHistory()
    const factor = event.deltaY > 0 ? 0.96 : 1.04
    setScale(crop.scale * factor)
    if (wheelTimer.current !== null) {
      window.clearTimeout(wheelTimer.current)
    }
    wheelTimer.current = window.setTimeout(() => {
      resumeHistory()
      wheelTimer.current = null
    }, 300)
  }

  const pointFromEvent = (
    event: ReactPointerEvent<HTMLDivElement>
  ): { x: number; y: number } | null => {
    const mask = baseMaskRef.current
    if (!mask) {
      return null
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const imagePoint = frameToImagePoint(
      { x: event.clientX - rect.left, y: event.clientY - rect.top },
      placement,
      source.bitmap.width,
      source.bitmap.height
    )
    return {
      x: (imagePoint.x / source.bitmap.width) * mask.width,
      y: (imagePoint.y / source.bitmap.height) * mask.height
    }
  }

  const paintAt = (point: { x: number; y: number }): void => {
    const mode = brush.mode
    const base = baseMaskRef.current
    const processed = processedMaskRef.current
    if (mode === 'off' || !base || !processed) {
      return
    }
    const baseContext = base.getContext('2d')
    const processedContext = processed.getContext('2d')
    if (!baseContext || !processedContext) {
      return
    }
    const radius = Math.max(1, (brush.size / 2) * (base.width / placement.width))
    const previous = lastPointRef.current
    if (previous) {
      paintBrushStroke(baseContext, previous, point, radius, brush.hardness, mode)
      paintBrushStroke(processedContext, previous, point, radius, brush.hardness, mode)
    } else {
      paintBrushDot(baseContext, point, radius, brush.hardness, mode)
      paintBrushDot(processedContext, point, radius, brush.hardness, mode)
    }
    lastPointRef.current = point
    drawForegroundRef.current()
  }

  const handleBrushDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const point = pointFromEvent(event)
    if (!point) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    paintingRef.current = true
    lastPointRef.current = null
    paintAt(point)
  }

  const handleBrushMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!paintingRef.current) {
      return
    }
    const point = pointFromEvent(event)
    if (point) {
      paintAt(point)
    }
  }

  const handleBrushUp = (): void => {
    if (!paintingRef.current) {
      return
    }
    paintingRef.current = false
    lastPointRef.current = null
    const base = baseMaskRef.current
    if (base) {
      setMask({ dataUrl: base.toDataURL('image/png'), width: base.width, height: base.height })
    }
  }

  return (
    <div
      ref={containerRef}
      className="flex h-full w-full items-center justify-center overflow-hidden"
    >
      {frame.width > 0 && frame.height > 0 ? (
        <div
          className="relative overflow-hidden rounded-md bg-[repeating-conic-gradient(var(--muted)_0%_25%,transparent_0%_50%)] bg-[length:20px_20px] shadow-inner"
          style={{ width: frame.width, height: frame.height }}
          onWheel={handleWheel}
        >
          <Stage width={frame.width} height={frame.height}>
            <Layer listening={false}>
              {backgroundCanvas ? <CanvasShape canvas={backgroundCanvas} /> : null}
            </Layer>
            <Layer ref={foregroundLayerRef}>
              <CanvasShape
                canvas={foregroundCanvas}
                draggable={!compare && brush.mode === 'off'}
                onDragStart={() => {
                  pauseHistory()
                }}
                onDragEnd={(event: Konva.KonvaEventObject<DragEvent>) => {
                  const node = event.target
                  setOffset(
                    crop.offsetX + node.x() / frameWidth,
                    crop.offsetY + node.y() / frameHeight
                  )
                  node.position({ x: 0, y: 0 })
                  resumeHistory()
                }}
              />
            </Layer>
            <Layer listening={false}>
              <Rect
                width={frame.width}
                height={frame.height}
                stroke="rgba(255,255,255,0.4)"
                strokeWidth={1}
              />
              <Line
                points={[frame.width / 3, 0, frame.width / 3, frame.height]}
                stroke="rgba(255,255,255,0.18)"
              />
              <Line
                points={[(frame.width / 3) * 2, 0, (frame.width / 3) * 2, frame.height]}
                stroke="rgba(255,255,255,0.18)"
              />
              <Line
                points={[0, frame.height / 3, frame.width, frame.height / 3]}
                stroke="rgba(255,255,255,0.18)"
              />
              <Line
                points={[0, (frame.height / 3) * 2, frame.width, (frame.height / 3) * 2]}
                stroke="rgba(255,255,255,0.18)"
              />
            </Layer>
          </Stage>

          {cutout.enabled && brush.mode !== 'off' && !compare ? (
            <div
              className="absolute inset-0 cursor-crosshair touch-none"
              onPointerDown={handleBrushDown}
              onPointerMove={handleBrushMove}
              onPointerUp={handleBrushUp}
              onPointerCancel={handleBrushUp}
            />
          ) : null}

          {crop.maskShape === 'circle' ? (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div
                className="rounded-full shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] ring-2 ring-white/80"
                style={{ width: circleSize, height: circleSize }}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
