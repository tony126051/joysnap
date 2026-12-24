import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type WheelEvent as ReactWheelEvent
} from 'react'
import {
  Circle as KonvaCircle,
  Ellipse as KonvaEllipse,
  Layer,
  Line,
  Rect,
  Shape,
  Stage
} from 'react-konva'
import type Konva from 'konva'
import { DEFAULT_ADJUSTMENTS, resolveAdjustments } from '@/features/adjustments/types'
import { drawBackground, drawForeground } from '@/features/background/render'
import { loadMaskCanvas, processMask } from '@/features/cutout/mask'
import { BrushMaskOverlay } from '@/features/masks/BrushMaskOverlay'
import { createCanvas } from '@/lib/canvas'
import { useTranslation } from 'react-i18next'
import {
  useEditorStore,
  beginHistoryTransaction,
  endHistoryTransaction
} from '@/stores/editorStore'
import { BrushOverlay } from './BrushOverlay'
import { analyzeFaceComposition } from './faceComposition'
import { computeFrameSize, computePlacement, DEFAULT_CROP } from './transform'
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
  const localMasks = useEditorStore((state) => state.localMasks)
  const cutout = useEditorStore((state) => state.cutout)
  const background = useEditorStore((state) => state.background)
  const backgroundImage = useEditorStore((state) => state.backgroundImage)
  const brush = useEditorStore((state) => state.brush)
  const maskBrush = useEditorStore((state) => state.maskBrush)
  const compositionGuide = useEditorStore((state) => state.compositionGuide)
  const adjustments = useEditorStore((state) => state.adjustments)
  const filterId = useEditorStore((state) => state.filterId)
  const setOffset = useEditorStore((state) => state.setOffset)
  const setScale = useEditorStore((state) => state.setScale)
  const setMask = useEditorStore((state) => state.setMask)
  const setMaskData = useEditorStore((state) => state.setMaskData)
  const setBrush = useEditorStore((state) => state.setBrush)
  const setMaskBrush = useEditorStore((state) => state.setMaskBrush)
  const selectedMaskId = useEditorStore((state) => state.selectedMaskId)
  const updateMaskGeometry = useEditorStore((state) => state.updateMaskGeometry)

  const foregroundLayerRef = useRef<Konva.Layer>(null)
  const baseMaskRef = useRef<HTMLCanvasElement | null>(null)
  const processedMaskRef = useRef<HTMLCanvasElement | null>(null)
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

  // 以 ≤192px 縮圖在畫布外做純本機臉部構圖分析（不影響匯出管線）
  const composition = useMemo(() => {
    if (!compositionGuide || compare || !source) {
      return null
    }
    const scale = Math.min(1, 192 / Math.max(source.bitmap.width, source.bitmap.height, 1))
    const width = Math.max(1, Math.round(source.bitmap.width * scale))
    const height = Math.max(1, Math.round(source.bitmap.height * scale))
    const canvas = createCanvas(width, height)
    const context = canvas.getContext('2d')
    if (!context) {
      return null
    }
    context.drawImage(source.bitmap, 0, 0, width, height)
    return analyzeFaceComposition(context.getImageData(0, 0, width, height))
  }, [compositionGuide, compare, source])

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
      localMasks: compare ? [] : localMasks,
      width: foregroundCanvas.width,
      height: foregroundCanvas.height
    })
    foregroundLayerRef.current?.batchDraw()
  }, [source, foregroundCanvas, compare, crop, cutout.enabled, adjustments, filterId, localMasks])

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
  const selectedMask = localMasks.find((mask) => mask.id === selectedMaskId) ?? null

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>): void => {
    if (compare) {
      return
    }
    if (wheelTimer.current === null) {
      beginHistoryTransaction()
    }
    const factor = event.deltaY > 0 ? 0.96 : 1.04
    setScale(crop.scale * factor)
    if (wheelTimer.current !== null) {
      window.clearTimeout(wheelTimer.current)
    }
    wheelTimer.current = window.setTimeout(() => {
      endHistoryTransaction()
      wheelTimer.current = null
    }, 300)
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
                  beginHistoryTransaction()
                }}
                onDragEnd={(event: Konva.KonvaEventObject<DragEvent>) => {
                  const node = event.target
                  setOffset(
                    crop.offsetX + node.x() / frameWidth,
                    crop.offsetY + node.y() / frameHeight
                  )
                  node.position({ x: 0, y: 0 })
                  endHistoryTransaction()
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
            {composition?.found && composition.box ? (
              <Layer listening={false}>
                <Rect
                  x={composition.box.x * frame.width}
                  y={composition.box.y * frame.height}
                  width={composition.box.width * frame.width}
                  height={composition.box.height * frame.height}
                  stroke="#22c55e"
                  strokeWidth={2}
                  dash={[6, 4]}
                />
              </Layer>
            ) : null}
            {selectedMask ? (
              <Layer>
                {selectedMask.type === 'linear' ? (
                  <>
                    <Line
                      points={[
                        selectedMask.geometry.x1 * frame.width,
                        selectedMask.geometry.y1 * frame.height,
                        selectedMask.geometry.x2 * frame.width,
                        selectedMask.geometry.y2 * frame.height
                      ]}
                      stroke="#f97316"
                      strokeWidth={2}
                      dash={[6, 4]}
                      listening={false}
                    />
                    <KonvaCircle
                      x={selectedMask.geometry.x1 * frame.width}
                      y={selectedMask.geometry.y1 * frame.height}
                      radius={8}
                      fill="#f97316"
                      stroke="#ffffff"
                      strokeWidth={2}
                      draggable
                      onDragEnd={(event) => {
                        const node = event.target
                        updateMaskGeometry(selectedMask.id, {
                          x1: Math.min(1, Math.max(0, node.x() / frame.width)),
                          y1: Math.min(1, Math.max(0, node.y() / frame.height))
                        })
                      }}
                    />
                    <KonvaCircle
                      x={selectedMask.geometry.x2 * frame.width}
                      y={selectedMask.geometry.y2 * frame.height}
                      radius={8}
                      fill="#f97316"
                      stroke="#ffffff"
                      strokeWidth={2}
                      draggable
                      onDragEnd={(event) => {
                        const node = event.target
                        updateMaskGeometry(selectedMask.id, {
                          x2: Math.min(1, Math.max(0, node.x() / frame.width)),
                          y2: Math.min(1, Math.max(0, node.y() / frame.height))
                        })
                      }}
                    />
                  </>
                ) : selectedMask.type === 'radial' ? (
                  <KonvaEllipse
                    x={selectedMask.geometry.cx * frame.width}
                    y={selectedMask.geometry.cy * frame.height}
                    radiusX={selectedMask.geometry.rx * frame.width}
                    radiusY={selectedMask.geometry.ry * frame.height}
                    rotation={selectedMask.geometry.rotation}
                    stroke="#f97316"
                    strokeWidth={2}
                    dash={[6, 4]}
                    fill="rgba(249, 115, 22, 0.08)"
                    draggable
                    onDragEnd={(event) => {
                      const node = event.target
                      updateMaskGeometry(selectedMask.id, {
                        cx: Math.min(1, Math.max(0, node.x() / frame.width)),
                        cy: Math.min(1, Math.max(0, node.y() / frame.height))
                      })
                    }}
                  />
                ) : null}
              </Layer>
            ) : null}
          </Stage>

          {cutout.enabled &&
          brush.mode !== 'off' &&
          !compare &&
          selectedMask?.type !== 'brush' &&
          selectedMask?.type !== 'redeye' ? (
            <BrushOverlay
              frameWidth={frame.width}
              frameHeight={frame.height}
              placement={placement}
              sourceWidth={source.bitmap.width}
              sourceHeight={source.bitmap.height}
              brushSize={brush.size}
              brushHardness={brush.hardness}
              brushMode={brush.mode === 'restore' ? 'restore' : 'erase'}
              getBaseMask={() => baseMaskRef.current}
              getProcessedMask={() => processedMaskRef.current}
              onMaskChange={() => drawForegroundRef.current()}
              onCommit={() => {
                const base = baseMaskRef.current
                if (base) {
                  setMask({
                    dataUrl: base.toDataURL('image/png'),
                    width: base.width,
                    height: base.height
                  })
                }
              }}
              onSizeChange={(delta) =>
                setBrush({ size: Math.min(120, Math.max(5, brush.size + delta)) })
              }
            />
          ) : null}

          {(selectedMask?.type === 'brush' || selectedMask?.type === 'redeye') && !compare ? (
            <BrushMaskOverlay
              geometry={selectedMask.geometry}
              frameWidth={frame.width}
              frameHeight={frame.height}
              brush={maskBrush}
              onCommit={(data) => setMaskData(selectedMask.id, data)}
              onSizeChange={(delta) => setMaskBrush({ size: maskBrush.size + delta })}
            />
          ) : null}

          {composition ? (
            <div
              role="status"
              aria-label={t('editor.compositionGuide')}
              aria-live="polite"
              className="pointer-events-none absolute top-2 left-2 rounded bg-background/85 px-2 py-1 text-[11px] text-foreground shadow"
            >
              {composition.found && composition.hints[0]
                ? t(`composition.hints.${composition.hints[0]}`)
                : t('composition.noFace')}
            </div>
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
