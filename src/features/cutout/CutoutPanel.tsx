import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HistorySlider } from '@/components/history-slider'
import { useToast } from '@/components/ui/toast'
import type { BackgroundMode } from '@/features/background/types'
import { cancelSegmentation } from '@/features/cutout/segmentationClient'
import { useBackgroundRemoval } from '@/features/cutout/useBackgroundRemoval'
import { cn } from '@/lib/utils'
import { useEditorStore } from '@/stores/editorStore'

const PRESET_BACKGROUND_COLORS = [
  '#ffffff',
  '#f4f4f5',
  '#18181b',
  '#dbeafe',
  '#fecaca',
  '#fde68a',
  '#bbf7d0'
]

const BACKGROUND_MODES: BackgroundMode[] = [
  'transparent',
  'solid',
  'gradient',
  'blur',
  'original',
  'image'
]

interface SliderRowProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  display?: string
  onChange: (value: number) => void
}

function SliderRow({ label, value, min, max, step = 1, display, onChange }: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span>{label}</span>
        <span className="text-muted-foreground">{display ?? value}</span>
      </div>
      <HistorySlider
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

function ColorRow({
  label,
  value,
  onChange
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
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

export function CutoutPanel() {
  const { t } = useTranslation()
  const source = useEditorStore((state) => state.source)
  const mask = useEditorStore((state) => state.mask)
  const cutout = useEditorStore((state) => state.cutout)
  const background = useEditorStore((state) => state.background)
  const brush = useEditorStore((state) => state.brush)
  const setCutout = useEditorStore((state) => state.setCutout)
  const setBackground = useEditorStore((state) => state.setBackground)
  const setBackgroundImage = useEditorStore((state) => state.setBackgroundImage)
  const setBrush = useEditorStore((state) => state.setBrush)
  const { run, running } = useBackgroundRemoval()
  const { toast } = useToast()
  const backgroundInputRef = useRef<HTMLInputElement>(null)

  const handleBackgroundImage = async (file: File): Promise<void> => {
    try {
      const image = await createImageBitmap(file)
      setBackgroundImage(image)
    } catch {
      toast(t('toast.backgroundLoadFailed'), t('toast.backgroundLoadFailedHint'))
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium">{t('cutout.title')}</p>
          {cutout.status === 'ready' ? (
            <label className="flex items-center gap-1.5 text-[11px]">
              <input
                type="checkbox"
                checked={cutout.enabled}
                onChange={(event) => setCutout({ enabled: event.target.checked })}
              />
              {t('cutout.enable')}
            </label>
          ) : null}
        </div>

        {cutout.status === 'loading' ? (
          <div className="space-y-1.5" aria-live="polite">
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${Math.max(5, Math.round(cutout.progress * 100))}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">
                {t('cutout.running', { percent: Math.round(cutout.progress * 100) })}
              </p>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-[11px]"
                onClick={() => cancelSegmentation()}
              >
                {t('cutout.cancel')}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            className="w-full"
            variant={cutout.status === 'ready' ? 'outline' : 'default'}
            onClick={() => void run()}
            disabled={!source || running}
          >
            <Wand2 aria-hidden="true" />
            {cutout.status === 'ready' ? t('cutout.rerun') : t('cutout.run')}
          </Button>
        )}

        {cutout.status === 'error' ? (
          <>
            <p className="text-[11px] text-destructive">{t('cutout.failed')}</p>
            {cutout.error ? (
              <p className="text-[10px] break-all text-muted-foreground">{cutout.error}</p>
            ) : null}
          </>
        ) : null}
        {cutout.status === 'ready' && mask ? (
          <p className="text-[11px] text-muted-foreground">
            {t('cutout.maskSize', { width: mask.width, height: mask.height })}
          </p>
        ) : null}
      </div>

      {cutout.enabled ? (
        <>
          <div className="space-y-2">
            <p className="text-xs font-medium">{t('cutout.brush')}</p>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { mode: 'off', label: t('cutout.brushOff') },
                  { mode: 'restore', label: t('cutout.brushRestore') },
                  { mode: 'erase', label: t('cutout.brushErase') }
                ] as const
              ).map(({ mode, label }) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={brush.mode === mode ? 'default' : 'outline'}
                  onClick={() => setBrush({ mode })}
                >
                  {label}
                </Button>
              ))}
            </div>
            {brush.mode !== 'off' ? (
              <>
                <SliderRow
                  label={t('cutout.brushSize')}
                  value={brush.size}
                  min={5}
                  max={120}
                  display={`${brush.size}px`}
                  onChange={(size) => setBrush({ size })}
                />
                <SliderRow
                  label={t('cutout.brushHardness')}
                  value={Math.round(brush.hardness * 100)}
                  min={0}
                  max={100}
                  display={`${Math.round(brush.hardness * 100)}%`}
                  onChange={(value) => setBrush({ hardness: value / 100 })}
                />
                <p className="text-[10px] text-muted-foreground">{t('cutout.brushKeyboardHint')}</p>
              </>
            ) : null}
          </div>

          <div className="space-y-3">
            <SliderRow
              label={t('cutout.feather')}
              value={cutout.feather}
              min={0}
              max={50}
              onChange={(feather) => setCutout({ feather })}
            />
            <SliderRow
              label={t('cutout.edgeShift')}
              value={cutout.edgeShift}
              min={-20}
              max={20}
              onChange={(edgeShift) => setCutout({ edgeShift })}
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium">{t('cutout.background')}</p>
            <div className="grid grid-cols-3 gap-1">
              {BACKGROUND_MODES.map((mode) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={background.mode === mode ? 'default' : 'outline'}
                  onClick={() => setBackground({ mode })}
                >
                  {t(`cutout.backgrounds.${mode}`)}
                </Button>
              ))}
            </div>

            {background.mode === 'solid' ? (
              <>
                <ColorRow
                  label={t('cutout.backgroundColor')}
                  value={background.color}
                  onChange={(color) => setBackground({ color })}
                />
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_BACKGROUND_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`${t('cutout.backgroundColor')} ${color}`}
                      onClick={() => setBackground({ color })}
                      className={cn(
                        'size-6 rounded-full border',
                        background.color === color && 'ring-2 ring-ring ring-offset-1'
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </>
            ) : null}

            {background.mode === 'gradient' ? (
              <>
                <ColorRow
                  label={t('cutout.gradientFrom')}
                  value={background.gradientFrom}
                  onChange={(gradientFrom) => setBackground({ gradientFrom })}
                />
                <ColorRow
                  label={t('cutout.gradientTo')}
                  value={background.gradientTo}
                  onChange={(gradientTo) => setBackground({ gradientTo })}
                />
                <SliderRow
                  label={t('cutout.angle')}
                  value={background.gradientAngle}
                  min={0}
                  max={360}
                  display={`${background.gradientAngle}°`}
                  onChange={(gradientAngle) => setBackground({ gradientAngle })}
                />
              </>
            ) : null}

            {background.mode === 'blur' ? (
              <SliderRow
                label={t('cutout.blurAmount')}
                value={background.blurAmount}
                min={0}
                max={40}
                onChange={(blurAmount) => setBackground({ blurAmount })}
              />
            ) : null}

            {background.mode === 'image' ? (
              <>
                <input
                  ref={backgroundInputRef}
                  type="file"
                  accept="image/*"
                  aria-label={t('cutout.chooseImage')}
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) {
                      void handleBackgroundImage(file)
                    }
                    event.target.value = ''
                  }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => backgroundInputRef.current?.click()}
                >
                  <Upload aria-hidden="true" />
                  {t('cutout.chooseImage')}
                </Button>
              </>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  )
}
