import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useEditorStore } from '@/stores/editorStore'
import { buildCurveLut, type CurveChannel, type CurvePoint } from './curve'

const CHANNELS: CurveChannel[] = ['rgb', 'red', 'green', 'blue']
const SIZE = 256

export function CurveEditor() {
  const { t } = useTranslation()
  const curve = useEditorStore((state) => state.adjustments.curve)
  const setCurve = useEditorStore((state) => state.setCurve)
  const [channel, setChannel] = useState<CurveChannel>('rgb')
  const svgRef = useRef<SVGSVGElement>(null)

  const points = curve[channel]
  const lut = buildCurveLut(points)
  const line = Array.from(lut, (value, index) => `${index},${255 - value}`).join(' ')

  const toCurvePoint = (event: { clientX: number; clientY: number }): CurvePoint => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 }
    }
    return {
      x: Math.round(Math.min(255, Math.max(0, ((event.clientX - rect.left) / rect.width) * 255))),
      y: Math.round(
        Math.min(255, Math.max(0, 255 - ((event.clientY - rect.top) / rect.height) * 255))
      )
    }
  }

  const updatePoint = (index: number, point: CurvePoint): void => {
    setCurve(
      channel,
      points.map((current, currentIndex) => (currentIndex === index ? point : current))
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium">{t('adjust.curve')}</p>
        <div className="flex gap-1">
          {CHANNELS.map((item) => (
            <Button
              key={item}
              size="sm"
              variant={channel === item ? 'default' : 'outline'}
              className="h-6 px-2 text-[10px]"
              onClick={() => setChannel(item)}
            >
              {t(`adjust.channels.${item}`)}
            </Button>
          ))}
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-label={t('adjust.curve')}
        role="img"
        className="aspect-square w-full touch-none rounded-md border bg-muted/20"
        onPointerDown={(event) => {
          if (event.target !== svgRef.current) {
            return
          }
          const point = toCurvePoint(event)
          setCurve(channel, [...points, point])
        }}
      >
        {[64, 128, 192].map((value) => (
          <g key={value} className="text-border" stroke="currentColor" strokeWidth={1}>
            <line x1={value} y1={0} x2={value} y2={SIZE} />
            <line x1={0} y1={value} x2={SIZE} y2={value} />
          </g>
        ))}
        <line
          x1={0}
          y1={SIZE}
          x2={SIZE}
          y2={0}
          stroke="currentColor"
          strokeDasharray="4 4"
          className="text-border"
        />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="pointer-events-none text-primary"
        />
        {points.map((point, index) => (
          <circle
            key={`${index}-${point.x}-${point.y}`}
            cx={point.x}
            cy={255 - point.y}
            r={6}
            strokeWidth={2}
            className="cursor-grab fill-background stroke-primary"
            onPointerDown={(event: ReactPointerEvent<SVGCircleElement>) => {
              event.stopPropagation()
              event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onPointerMove={(event: ReactPointerEvent<SVGCircleElement>) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
                return
              }
              updatePoint(index, toCurvePoint(event))
            }}
            onDoubleClick={() => {
              if (point.x === 0 || point.x === 255) {
                return
              }
              setCurve(
                channel,
                points.filter((_, currentIndex) => currentIndex !== index)
              )
            }}
          />
        ))}
      </svg>
    </div>
  )
}
