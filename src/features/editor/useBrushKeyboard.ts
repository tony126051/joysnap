import { useCallback, useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { clamp } from '@/lib/math'

export interface BrushCursorPoint {
  x: number
  y: number
}

export function clampToFrame(
  point: BrushCursorPoint,
  width: number,
  height: number
): BrushCursorPoint {
  return {
    x: clamp(point.x, 0, width),
    y: clamp(point.y, 0, height)
  }
}

interface UseBrushKeyboardOptions {
  frameWidth: number
  frameHeight: number
  onStamp: (point: BrushCursorPoint) => void
  onSizeChange: (delta: number) => void
}

interface UseBrushKeyboardResult {
  cursor: BrushCursorPoint
  setCursor: (point: BrushCursorPoint) => void
  handleKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void
}

const STEP = 5
const FAST_STEP = 20
const DELTAS: Record<string, BrushCursorPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }
}

export function useBrushKeyboard({
  frameWidth,
  frameHeight,
  onStamp,
  onSizeChange
}: UseBrushKeyboardOptions): UseBrushKeyboardResult {
  const [cursor, setCursorState] = useState<BrushCursorPoint>({
    x: frameWidth / 2,
    y: frameHeight / 2
  })

  useEffect(() => {
    setCursorState({ x: frameWidth / 2, y: frameHeight / 2 })
  }, [frameWidth, frameHeight])

  const setCursor = useCallback(
    (point: BrushCursorPoint) => {
      setCursorState(clampToFrame(point, frameWidth, frameHeight))
    },
    [frameWidth, frameHeight]
  )

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>) => {
      const step = event.shiftKey ? FAST_STEP : STEP
      const delta = DELTAS[event.key]
      if (delta) {
        event.preventDefault()
        setCursorState((current) =>
          clampToFrame(
            { x: current.x + delta.x * step, y: current.y + delta.y * step },
            frameWidth,
            frameHeight
          )
        )
        return
      }

      switch (event.key) {
        case 'Enter':
        case ' ':
          event.preventDefault()
          onStamp(cursor)
          break
        case '[':
          event.preventDefault()
          onSizeChange(-5)
          break
        case ']':
          event.preventDefault()
          onSizeChange(5)
          break
        default:
          break
      }
    },
    [cursor, frameWidth, frameHeight, onStamp, onSizeChange]
  )

  return { cursor, setCursor, handleKeyDown }
}
