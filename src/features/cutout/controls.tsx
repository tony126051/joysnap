import { HistorySlider } from '@/components/history-slider'
import { historyTransactionHandlers } from '@/stores/editorStore'

interface SliderRowProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  display?: string
  onChange: (value: number) => void
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  onChange
}: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span>{label}</span>
        <span className="text-muted-foreground">{display ?? value}</span>
      </div>
      <HistorySlider
        {...historyTransactionHandlers}
        value={[value]}
        min={min}
        max={max}
        step={step}
        aria-label={label}
        valueText={display ?? String(value)}
        onValueChange={(values) => onChange(values[0] ?? min)}
      />
    </div>
  )
}

interface ColorRowProps {
  label: string
  value: string
  onChange: (value: string) => void
}

export function ColorRow({ label, value, onChange }: ColorRowProps) {
  return (
    <label className="flex items-center justify-between text-xs">
      <span>{label}</span>
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-7 w-12 rounded border bg-transparent"
      />
    </label>
  )
}
