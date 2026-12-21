import { useTranslation } from 'react-i18next'
import { HistorySlider } from '@/components/history-slider'
import { historyTransactionHandlers, useEditorStore } from '@/stores/editorStore'
import type { ColorGradeKey } from './colorGrade'

const CHANNELS: ColorGradeKey[] = ['shadows', 'midtones', 'highlights']

export function ColorGradePanel() {
  const { t } = useTranslation()
  const colorGrade = useEditorStore((state) => state.adjustments.colorGrade)
  const setColorGrade = useEditorStore((state) => state.setColorGrade)

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium">{t('adjust.colorGrade')}</p>
      {CHANNELS.map((channel) => {
        const value = colorGrade[channel]
        const label = t(`adjust.grade.${channel}`)
        return (
          <div key={channel} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span>{label}</span>
              <input
                type="color"
                aria-label={label}
                value={value.color}
                onChange={(event) => setColorGrade(channel, { color: event.target.value })}
                className="h-6 w-10 rounded border bg-transparent"
              />
            </div>
            <HistorySlider
              {...historyTransactionHandlers}
              value={[value.amount]}
              min={0}
              max={100}
              step={1}
              aria-label={label}
              valueText={String(value.amount)}
              onValueChange={(values) => setColorGrade(channel, { amount: values[0] ?? 0 })}
            />
          </div>
        )
      })}
    </div>
  )
}
