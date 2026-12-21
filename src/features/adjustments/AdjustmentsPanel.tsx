import { useTranslation } from 'react-i18next'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HistorySlider } from '@/components/history-slider'
import { useEditorStore, historyTransactionHandlers } from '@/stores/editorStore'
import { ColorGradePanel } from './ColorGradePanel'
import { CurveEditor } from './CurveEditor'
import { Histogram } from './Histogram'
import { HslPanel } from './HslPanel'
import { FILTER_PRESETS, type NumericAdjustmentKey } from './types'

interface AdjustmentRow {
  key: NumericAdjustmentKey
  min: number
  max: number
}

interface AdjustmentGroup {
  titleKey: string
  rows: AdjustmentRow[]
}

const GROUPS: AdjustmentGroup[] = [
  {
    titleKey: 'adjust.groups.tone',
    rows: [
      { key: 'exposure', min: -100, max: 100 },
      { key: 'brightness', min: -100, max: 100 },
      { key: 'contrast', min: -100, max: 100 },
      { key: 'highlights', min: -100, max: 100 },
      { key: 'shadows', min: -100, max: 100 },
      { key: 'whites', min: -100, max: 100 },
      { key: 'blacks', min: -100, max: 100 }
    ]
  },
  {
    titleKey: 'adjust.groups.color',
    rows: [
      { key: 'temperature', min: -100, max: 100 },
      { key: 'vibrance', min: -100, max: 100 },
      { key: 'saturation', min: -100, max: 100 }
    ]
  },
  {
    titleKey: 'adjust.groups.presence',
    rows: [
      { key: 'clarity', min: 0, max: 100 },
      { key: 'dehaze', min: -100, max: 100 },
      { key: 'texture', min: 0, max: 100 }
    ]
  },
  {
    titleKey: 'adjust.groups.detail',
    rows: [
      { key: 'sharpen', min: 0, max: 100 },
      { key: 'sharpenMask', min: 0, max: 100 },
      { key: 'smooth', min: 0, max: 100 },
      { key: 'noiseLuma', min: 0, max: 100 },
      { key: 'noiseColor', min: 0, max: 100 }
    ]
  },
  {
    titleKey: 'adjust.groups.effects',
    rows: [
      { key: 'comic', min: 0, max: 100 },
      { key: 'lineArt', min: 0, max: 100 },
      { key: 'halftone', min: 0, max: 100 },
      { key: 'vintage', min: 0, max: 100 },
      { key: 'pixelate', min: 0, max: 100 },
      { key: 'glitch', min: 0, max: 100 },
      { key: 'emboss', min: 0, max: 100 },
      { key: 'neon', min: 0, max: 100 },
      { key: 'oilPaint', min: 0, max: 100 },
      { key: 'watercolor', min: 0, max: 100 }
    ]
  }
]

export function AdjustmentsPanel() {
  const { t } = useTranslation()
  const adjustments = useEditorStore((state) => state.adjustments)
  const filterId = useEditorStore((state) => state.filterId)
  const setAdjustment = useEditorStore((state) => state.setAdjustment)
  const setFilter = useEditorStore((state) => state.setFilter)
  const resetAdjustments = useEditorStore((state) => state.resetAdjustments)
  const activeFilter = filterId ?? 'original'

  return (
    <div className="space-y-5">
      <Histogram />

      <div className="space-y-2">
        <p className="text-xs font-medium">{t('adjust.filter')}</p>
        <div className="grid grid-cols-3 gap-1">
          {FILTER_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              size="sm"
              variant={activeFilter === preset.id ? 'default' : 'outline'}
              onClick={() => setFilter(preset.id === 'original' ? null : preset.id)}
            >
              {t(`adjust.filters.${preset.id}`)}
            </Button>
          ))}
        </div>
      </div>

      {GROUPS.map((group) => (
        <section key={group.titleKey} className="space-y-3">
          <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {t(group.titleKey)}
          </h3>
          {group.rows.map(({ key, min, max }) => {
            const label = t(`adjust.${key}`)
            return (
              <div
                key={key}
                className="space-y-1.5"
                title={t('adjust.hint')}
                onDoubleClick={() => setAdjustment(key, 0)}
              >
                <div className="flex items-center justify-between text-xs">
                  <span>{label}</span>
                  <span className="text-muted-foreground">
                    {adjustments[key] > 0 ? `+${adjustments[key]}` : adjustments[key]}
                  </span>
                </div>
                <HistorySlider
                  {...historyTransactionHandlers}
                  value={[adjustments[key]]}
                  min={min}
                  max={max}
                  step={1}
                  aria-label={label}
                  valueText={String(adjustments[key])}
                  onValueChange={(values) => setAdjustment(key, values[0] ?? 0)}
                />
              </div>
            )
          })}
        </section>
      ))}

      <CurveEditor />
      <HslPanel />
      <ColorGradePanel />

      <Button variant="outline" size="sm" className="w-full" onClick={resetAdjustments}>
        <RotateCcw aria-hidden="true" />
        {t('adjust.resetAll')}
      </Button>

      <p className="text-[11px] leading-relaxed text-muted-foreground">{t('adjust.hint')}</p>
    </div>
  )
}
