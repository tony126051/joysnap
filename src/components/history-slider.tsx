import type { ComponentProps } from 'react'
import { Slider } from '@/components/ui/slider'

interface HistorySliderProps extends ComponentProps<typeof Slider> {
  onInteractionStart?: () => void
  onInteractionEnd?: () => void
}

/** 滑桿的一次拖曳可在外層合併為單一 undo 步驟（由呼叫端注入 history 行為） */
export function HistorySlider({
  onInteractionStart,
  onInteractionEnd,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  ...props
}: HistorySliderProps) {
  return (
    <Slider
      {...props}
      onPointerDown={(event) => {
        onInteractionStart?.()
        onPointerDown?.(event)
      }}
      onPointerUp={(event) => {
        onInteractionEnd?.()
        onPointerUp?.(event)
      }}
      onPointerCancel={(event) => {
        onInteractionEnd?.()
        onPointerCancel?.(event)
      }}
    />
  )
}
