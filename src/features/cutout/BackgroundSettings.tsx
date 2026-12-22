import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { GALLERY_BACKGROUNDS, type GalleryBackground } from '@/features/background/gallery'
import type { BackgroundMode } from '@/features/background/types'
import { useEditorStore } from '@/stores/editorStore'
import { ColorRow, SliderRow } from './controls'

const BACKGROUND_MODES: BackgroundMode[] = [
  'transparent',
  'solid',
  'gradient',
  'gallery',
  'blur',
  'original',
  'image'
]

const GALLERY_THUMBNAIL_SIZE = 64

interface GalleryThumbnailProps {
  preset: GalleryBackground
  selected: boolean
  onSelect: () => void
}

function GalleryThumbnail({ preset, selected, onSelect }: GalleryThumbnailProps) {
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) {
      return
    }
    context.clearRect(0, 0, canvas.width, canvas.height)
    preset.draw(context, canvas.width, canvas.height)
  }, [preset])

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex flex-col items-center gap-1 rounded-md border p-1 text-[11px] leading-tight transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none ${
        selected ? 'border-primary ring-2 ring-ring ring-offset-1' : 'border-border'
      }`}
    >
      <canvas
        ref={canvasRef}
        width={GALLERY_THUMBNAIL_SIZE}
        height={GALLERY_THUMBNAIL_SIZE}
        aria-hidden="true"
        className="size-12 rounded-sm"
      />
      <span>{t(`cutout.gallery.${preset.id}`)}</span>
    </button>
  )
}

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
            aria-pressed={background.mode === mode}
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

      {background.mode === 'gallery' ? (
        <div
          role="group"
          aria-label={t('cutout.backgrounds.gallery')}
          className="grid grid-cols-3 gap-1.5"
        >
          {GALLERY_BACKGROUNDS.map((preset) => (
            <GalleryThumbnail
              key={preset.id}
              preset={preset}
              selected={background.galleryId === preset.id}
              onSelect={() => setBackground({ mode: 'gallery', galleryId: preset.id })}
            />
          ))}
        </div>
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
