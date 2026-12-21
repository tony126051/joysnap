import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { HistorySlider } from '@/components/history-slider'
import { historyTransactionHandlers, useEditorStore } from '@/stores/editorStore'

const PRESETS = [
  { id: 'light', luma: 20, color: 25 },
  { id: 'medium', luma: 45, color: 50 },
  { id: 'strong', luma: 75, color: 70 }
] as const

export function PureSignalPanel() {
  const { t } = useTranslation()
  const adjustments = useEditorStore((state) => state.adjustments)
  const setAdjustment = useEditorStore((state) => state.setAdjustment)

  const rows = [
    { key: 'noiseLuma', label: t('adjust.noiseLuma') },
    { key: 'noiseColor', label: t('adjust.noiseColor') }
  ] as const

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold">PureSignal</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {t('pureSignal.hint')}
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium">{t('pureSignal.presets')}</p>
        <div className="grid grid-cols-3 gap-1">
          {PRESETS.map((preset) => {
            const active =
              adjustments.noiseLuma === preset.luma && adjustments.noiseColor === preset.color
            return (
              <Button
                key={preset.id}
                size="sm"
                variant={active ? 'default' : 'outline'}
                onClick={() => {
                  setAdjustment('noiseLuma', preset.luma)
                  setAdjustment('noiseColor', preset.color)
                }}
              >
                {t(`pureSignal.presetNames.${preset.id}`)}
              </Button>
            )
          })}
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="w-full"
          onClick={() => {
            setAdjustment('noiseLuma', 0)
            setAdjustment('noiseColor', 0)
          }}
        >
          {t('pureSignal.reset')}
        </Button>
      </div>

      {rows.map(({ key, label }) => (
        <div key={key} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span>{label}</span>
            <span className="text-muted-foreground">{adjustments[key]}</span>
          </div>
          <HistorySlider
            {...historyTransactionHandlers}
            value={[adjustments[key]]}
            min={0}
            max={100}
            step={1}
            aria-label={label}
            valueText={String(adjustments[key])}
            onValueChange={(values) => setAdjustment(key, values[0] ?? 0)}
          />
        </div>
      ))}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {t('pureSignal.detailHint')}
      </p>
    </div>
  )
}
