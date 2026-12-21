import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { HistorySlider } from '@/components/history-slider'
import { useToast } from '@/components/ui/toast'
import { loadImageSource } from '@/features/import/imageFile'
import type { RawDenoiseLevel } from '@/features/import/rawFile'
import { historyTransactionHandlers, useEditorStore } from '@/stores/editorStore'
import { ISO_DENOISE_PRESETS, isoPresetForIso, matchingIsoPreset } from './noiseProfile'

const PRESETS = [
  { id: 'light', luma: 20, color: 25 },
  { id: 'medium', luma: 45, color: 50 },
  { id: 'strong', luma: 75, color: 70 }
] as const

const RAW_LEVELS: RawDenoiseLevel[] = ['off', 'light', 'strong']

export function PureSignalPanel() {
  const { t } = useTranslation()
  const adjustments = useEditorStore((state) => state.adjustments)
  const setAdjustment = useEditorStore((state) => state.setAdjustment)
  const source = useEditorStore((state) => state.source)
  const replaceSource = useEditorStore((state) => state.replaceSource)
  const { toast } = useToast()
  const [rawLevel, setRawLevel] = useState<RawDenoiseLevel>('off')
  const [applyingRaw, setApplyingRaw] = useState(false)

  const rows = [
    { key: 'noiseLuma', label: t('adjust.noiseLuma') },
    { key: 'noiseColor', label: t('adjust.noiseColor') },
    { key: 'wavelet', label: t('adjust.waveletDenoise') }
  ] as const

  const activeIso = matchingIsoPreset(
    adjustments.noiseLuma,
    adjustments.noiseColor,
    adjustments.wavelet
  )

  const applyRawDenoise = async (): Promise<void> => {
    if (!source?.rawOriginal || applyingRaw) {
      return
    }
    setApplyingRaw(true)
    try {
      const loaded = await loadImageSource(source.rawOriginal, { rawDenoise: rawLevel })
      replaceSource(loaded)
      toast(t('pureSignal.rawApplied'))
    } catch {
      toast(t('toast.photoLoadFailed'), t('errors.RAW_DECODE_FAILED'))
    } finally {
      setApplyingRaw(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold">PureSignal</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {t('pureSignal.hint')}
        </p>
      </div>

      {source?.rawOriginal ? (
        <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
          <p className="text-xs font-medium">{t('pureSignal.rawTitle')}</p>
          <div className="grid grid-cols-3 gap-1">
            {RAW_LEVELS.map((level) => (
              <Button
                key={level}
                size="sm"
                variant={rawLevel === level ? 'default' : 'outline'}
                disabled={applyingRaw}
                onClick={() => setRawLevel(level)}
              >
                {t(`pureSignal.rawLevels.${level}`)}
              </Button>
            ))}
          </div>
          <Button
            size="sm"
            className="w-full"
            disabled={applyingRaw}
            onClick={() => void applyRawDenoise()}
          >
            {applyingRaw ? t('pureSignal.rawApplying') : t('pureSignal.rawApply')}
          </Button>
          <p className="text-[10px] text-muted-foreground">{t('pureSignal.rawHint')}</p>
        </div>
      ) : null}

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

      <div className="space-y-1.5">
        <p className="text-xs font-medium">{t('pureSignal.isoProfile')}</p>
        <select
          aria-label={t('pureSignal.isoProfile')}
          value={activeIso ?? ''}
          onChange={(event) => {
            const preset = isoPresetForIso(Number(event.target.value))
            if (!preset) {
              return
            }
            setAdjustment('noiseLuma', preset.luma)
            setAdjustment('noiseColor', preset.color)
            setAdjustment('wavelet', preset.wavelet)
          }}
          className="h-8 w-full rounded-md border bg-background px-2 text-xs"
        >
          <option value="">{t('pureSignal.isoCustom')}</option>
          {ISO_DENOISE_PRESETS.map((preset) => (
            <option key={preset.iso} value={preset.iso}>
              ISO {preset.iso}
            </option>
          ))}
        </select>
        <p className="text-[10px] text-muted-foreground">{t('pureSignal.isoHint')}</p>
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
