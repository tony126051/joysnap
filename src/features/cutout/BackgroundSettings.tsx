import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { BackgroundMode } from '@/features/background/types'
import { useEditorStore } from '@/stores/editorStore'
import { ColorRow, SliderRow } from './controls'

const BACKGROUND_MODES: BackgroundMode[] = [
  'transparent',
  'solid',
  'gradient',
  'blur',
  'original',
  'image'
]

const PRESET_BACKGROUND_COLORS = [
  '#ffffff',
  '#f4f4f5',
  '#18181b',
  '#dbeafe',
  '#fecaca',
  '#fde68a',
  '#bbf7d0'
]

export function BackgroundSettings() {
  const { t } = useTranslation()
  const background = useEditorStore((state) => state.background)
  const setBackground = useEditorStore((state) => state.setBackground)
  const setBackgroundImage = useEditorStore((state) => state.setBackgroundImage)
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
                className={`size-6 rounded-full border ${
                  background.color === color ? 'ring-2 ring-ring ring-offset-1' : ''
                }`}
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
  )
}
