import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HistorySlider } from '@/components/history-slider'
import { historyTransactionHandlers, useEditorStore } from '@/stores/editorStore'
import {
  DEFAULT_REDEYE_INTENSITY,
  MAX_MASK_BRUSH_SIZE,
  type LocalMaskAdjustmentKey
} from './types'

const ADJUSTMENT_ROWS: Array<{ key: LocalMaskAdjustmentKey }> = [
  { key: 'exposure' },
  { key: 'contrast' },
  { key: 'saturation' },
  { key: 'temperature' }
]

const LINEAR_FIELDS = ['x1', 'y1', 'x2', 'y2'] as const
const RADIAL_FIELDS = ['cx', 'cy', 'rx', 'ry'] as const

interface MaskSliderProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

function MaskSlider({ label, value, min, max, onChange }: MaskSliderProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span>{label}</span>
        <span className="text-muted-foreground">{Math.round(value)}</span>
      </div>
      <HistorySlider
        {...historyTransactionHandlers}
        value={[value]}
        min={min}
        max={max}
        step={1}
        aria-label={label}
        valueText={String(Math.round(value))}
        onValueChange={(values) => onChange(values[0] ?? min)}
      />
    </div>
  )
}

export function LocalMasksPanel() {
  const { t } = useTranslation()
  const localMasks = useEditorStore((state) => state.localMasks)
  const selectedMaskId = useEditorStore((state) => state.selectedMaskId)
  const addMask = useEditorStore((state) => state.addMask)
  const removeMask = useEditorStore((state) => state.removeMask)
  const selectMask = useEditorStore((state) => state.selectMask)
  const updateMask = useEditorStore((state) => state.updateMask)
  const updateMaskGeometry = useEditorStore((state) => state.updateMaskGeometry)
  const setMaskData = useEditorStore((state) => state.setMaskData)
  const setRedeyeIntensity = useEditorStore((state) => state.setRedeyeIntensity)
  const setMaskAdjustment = useEditorStore((state) => state.setMaskAdjustment)
  const maskBrush = useEditorStore((state) => state.maskBrush)
  const setMaskBrush = useEditorStore((state) => state.setMaskBrush)

  const selected = localMasks.find((mask) => mask.id === selectedMaskId) ?? null
  const brushData =
    selected?.type === 'brush' || selected?.type === 'redeye' ? selected.geometry.data : null

  const coverage = useMemo(() => {
    if (!brushData || brushData.length === 0) {
      return 0
    }
    let painted = 0
    for (let index = 0; index < brushData.length; index += 1) {
      if (brushData[index]) {
        painted += 1
      }
    }
    return (painted / brushData.length) * 100
  }, [brushData])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1">
        <Button size="sm" variant="outline" onClick={() => addMask('linear')}>
          <Plus aria-hidden="true" />
          {t('masks.linear')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => addMask('radial')}>
          <Plus aria-hidden="true" />
          {t('masks.radial')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => addMask('subject')}>
          <Plus aria-hidden="true" />
          {t('masks.subject')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => addMask('brush')}>
          <Plus aria-hidden="true" />
          {t('masks.brush')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => addMask('redeye')}>
          <Plus aria-hidden="true" />
          {t('masks.types.redeye')}
        </Button>
      </div>

      {localMasks.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">{t('masks.empty')}</p>
      ) : (
        <div className="space-y-1">
          {localMasks.map((mask, index) => (
            <div
              key={mask.id}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 ${
                selectedMaskId === mask.id ? 'border-primary bg-primary/5' : ''
              }`}
            >
              <button
                type="button"
                className="flex-1 text-left text-xs"
                onClick={() => selectMask(mask.id)}
              >
                {index + 1}. {t(`masks.types.${mask.type}`)}
              </button>
              <Button
                size="icon"
                variant="ghost"
                className="size-6"
                aria-label={t('masks.remove')}
                onClick={() => removeMask(mask.id)}
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {selected ? (
        <>
          {selected.type === 'redeye' ? null : (
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={selected.inverted}
                onChange={(event) => updateMask(selected.id, { inverted: event.target.checked })}
              />
              {t('masks.invert')}
            </label>
          )}

          {selected.type === 'brush' || selected.type === 'redeye' ? (
            <div className="space-y-2">
              <p className="text-xs font-medium">{t('masks.brushControls')}</p>
              <div className="grid grid-cols-2 gap-1">
                <Button
                  size="sm"
                  variant={maskBrush.mode === 'add' ? 'default' : 'outline'}
                  onClick={() => setMaskBrush({ mode: 'add' })}
                >
                  {t('masks.brushAdd')}
                </Button>
                <Button
                  size="sm"
                  variant={maskBrush.mode === 'erase' ? 'default' : 'outline'}
                  onClick={() => setMaskBrush({ mode: 'erase' })}
                >
                  {t('masks.brushErase')}
                </Button>
              </div>
              <MaskSlider
                label={t('masks.brushSize')}
                value={maskBrush.size}
                min={5}
                max={MAX_MASK_BRUSH_SIZE}
                onChange={(size) => setMaskBrush({ size })}
              />
              <MaskSlider
                label={t('masks.brushHardness')}
                value={Math.round(maskBrush.hardness * 100)}
                min={0}
                max={100}
                onChange={(hardness) => setMaskBrush({ hardness: hardness / 100 })}
              />
              {selected.type === 'redeye' ? (
                <MaskSlider
                  label={t('masks.redeyeIntensity')}
                  value={selected.redeyeIntensity ?? DEFAULT_REDEYE_INTENSITY}
                  min={0}
                  max={100}
                  onChange={(value) => setRedeyeIntensity(selected.id, value)}
                />
              ) : null}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{t('masks.brushCoverage', { percent: coverage.toFixed(1) })}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setMaskData(
                      selected.id,
                      new Uint8Array(selected.geometry.width * selected.geometry.height)
                    )
                  }
                >
                  {t('masks.brushClear')}
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">{t('masks.brushHint')}</p>
            </div>
          ) : null}

          {selected.type === 'subject' ||
          selected.type === 'brush' ||
          selected.type === 'redeye' ? null : (
            <div className="space-y-2">
              <p className="text-xs font-medium">{t('masks.geometry')}</p>
              {selected.type === 'linear' ? (
                LINEAR_FIELDS.map((field) => (
                  <MaskSlider
                    key={field}
                    label={t(`masks.geometryFields.${field}`)}
                    value={selected.geometry[field] * 100}
                    min={0}
                    max={100}
                    onChange={(value) => updateMaskGeometry(selected.id, { [field]: value / 100 })}
                  />
                ))
              ) : (
                <>
                  {RADIAL_FIELDS.map((field) => (
                    <MaskSlider
                      key={field}
                      label={t(`masks.geometryFields.${field}`)}
                      value={selected.geometry[field] * 100}
                      min={0}
                      max={100}
                      onChange={(value) =>
                        updateMaskGeometry(selected.id, { [field]: value / 100 })
                      }
                    />
                  ))}
                  <MaskSlider
                    label={t('masks.geometryFields.rotation')}
                    value={selected.geometry.rotation}
                    min={-180}
                    max={180}
                    onChange={(rotation) => updateMaskGeometry(selected.id, { rotation })}
                  />
                  <MaskSlider
                    label={t('masks.geometryFields.feather')}
                    value={selected.geometry.feather * 100}
                    min={0}
                    max={100}
                    onChange={(feather) =>
                      updateMaskGeometry(selected.id, { feather: feather / 100 })
                    }
                  />
                </>
              )}
            </div>
          )}

          {selected.type === 'redeye' ? null : (
            <div className="space-y-2">
              <p className="text-xs font-medium">{t('masks.adjustments')}</p>
              {ADJUSTMENT_ROWS.map(({ key }) => (
                <MaskSlider
                  key={key}
                  label={t(`masks.adjustmentFields.${key}`)}
                  value={selected.adjustments[key]}
                  min={-100}
                  max={100}
                  onChange={(value) => setMaskAdjustment(selected.id, key, value)}
                />
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
