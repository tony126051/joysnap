import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { HistorySlider } from '@/components/history-slider'
import { historyTransactionHandlers, useEditorStore } from '@/stores/editorStore'
import { COLOR_RANGES, HSL_SWATCHES, type ColorRange } from './hsl'

const BAND_ROWS = [
  { key: 'hue', labelKey: 'adjust.hue' },
  { key: 'saturation', labelKey: 'adjust.saturation' },
  { key: 'luminance', labelKey: 'adjust.luminance' }
] as const

export function HslPanel() {
  const { t } = useTranslation()
  const hsl = useEditorStore((state) => state.adjustments.hsl)
  const setHsl = useEditorStore((state) => state.setHsl)
  const [range, setRange] = useState<ColorRange>('red')
  const band = hsl[range]

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">{t('adjust.hsl')}</p>
      <div className="flex flex-wrap gap-1.5">
        {COLOR_RANGES.map((item) => (
          <button
            key={item}
            type="button"
            aria-label={t(`adjust.colors.${item}`)}
            aria-pressed={range === item}
            onClick={() => setRange(item)}
            className={`size-6 rounded-full border ${
              range === item ? 'ring-2 ring-ring ring-offset-1' : ''
            }`}
            style={{ backgroundColor: HSL_SWATCHES[item] }}
          />
        ))}
      </div>

      {BAND_ROWS.map(({ key, labelKey }) => (
        <div key={key} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span>{t(labelKey)}</span>
            <span className="text-muted-foreground">
              {band[key] > 0 ? `+${band[key]}` : band[key]}
            </span>
          </div>
          <HistorySlider
            {...historyTransactionHandlers}
            value={[band[key]]}
            min={-100}
            max={100}
            step={1}
            aria-label={t(labelKey)}
            valueText={String(band[key])}
            onValueChange={(values) => setHsl(range, { [key]: values[0] ?? 0 })}
          />
        </div>
      ))}
    </div>
  )
}
