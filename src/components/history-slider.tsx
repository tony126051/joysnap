import type { ComponentProps } from 'react'
import { Slider } from '@/components/ui/slider'
import { pauseHistory, resumeHistory } from '@/stores/editorStore'

type HistorySliderProps = ComponentProps<typeof Slider>

/** 拖曳期間暫停 undo 記錄，放開後恢復，避免每次像素變更都進歷史 */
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
        pauseHistory()
        onPointerDown?.(event)
      }}
      onPointerUp={(event) => {
        resumeHistory()
        onPointerUp?.(event)
      }}
      onPointerCancel={(event) => {
        resumeHistory()
        onPointerCancel?.(event)
      }}
    />
  )
}
