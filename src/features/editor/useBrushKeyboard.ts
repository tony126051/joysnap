import { useCallback, useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'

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
    x: Math.min(Math.max(point.x, 0), width),
    y: Math.min(Math.max(point.y, 0), height)
  }
}

interface UseBrushKeyboardOptions {
  frameWidth: number
  frameHeight: number
  enabled: boolean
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

export function useBrushKeyboard({
  frameWidth,
  frameHeight,
  enabled,
  onStamp,
  onSizeChange
}: UseBrushKeyboardOptions): UseBrushKeyboardResult {
  const [cursor, setCursorState] = useState<BrushCursorPoint>({
    x: frameWidth / 2,
    y: frameHeight / 2
  })

  useEffect(() => {
    if (enabled) {
      setCursorState({ x: frameWidth / 2, y: frameHeight / 2 })
    }
  }, [enabled, frameWidth, frameHeight])

  const setCursor = useCallback(
    (point: BrushCursorPoint) => {
      setCursorState(clampToFrame(point, frameWidth, frameHeight))
    },
    [frameWidth, frameHeight]
  )

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>) => {
      if (!enabled) {
        return
      }
      const step = event.shiftKey ? FAST_STEP : STEP
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault()
          setCursorState((current) =>
            clampToFrame({ x: current.x - step, y: current.y }, frameWidth, frameHeight)
          )
          break
        case 'ArrowRight':
          event.preventDefault()
          setCursorState((current) =>
            clampToFrame({ x: current.x + step, y: current.y }, frameWidth, frameHeight)
          )
          break
        case 'ArrowUp':
          event.preventDefault()
          setCursorState((current) =>
            clampToFrame({ x: current.x, y: current.y - step }, frameWidth, frameHeight)
          )
          break
        case 'ArrowDown':
          event.preventDefault()
          setCursorState((current) =>
            clampToFrame({ x: current.x, y: current.y + step }, frameWidth, frameHeight)
          )
          break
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
    [enabled, cursor, frameWidth, frameHeight, onStamp, onSizeChange]
  )

  return { cursor, setCursor, handleKeyDown }
}
