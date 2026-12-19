import type { ComponentProps } from 'react'
import { Slider } from '@/components/ui/slider'
import { beginHistoryTransaction, endHistoryTransaction } from '@/stores/editorStore'

type HistorySliderProps = ComponentProps<typeof Slider>

/** 一次拖曳合併為單一 undo 步驟 */
export function HistorySlider({
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  ...props
}: HistorySliderProps) {
  return (
    <Slider
      {...props}
      onPointerDown={(event) => {
        beginHistoryTransaction()
        onPointerDown?.(event)
      }}
      onPointerUp={(event) => {
        endHistoryTransaction()
        onPointerUp?.(event)
      }}
      onPointerCancel={(event) => {
        endHistoryTransaction()
        onPointerCancel?.(event)
      }}
    />
  )
}
