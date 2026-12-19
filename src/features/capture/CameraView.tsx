import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Check,
  FlipHorizontal2,
  ImagePlus,
  RefreshCw,
  RotateCcw
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useCamera } from './useCamera'

const COUNTDOWN_OPTIONS = [0, 3, 5] as const

interface CameraViewProps {
  onBack: () => void
  onImport: () => void
  onUseFile: (file: File) => void
}

function CameraGuides() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
        {Array.from({ length: 9 }).map((_, index) => (
          <div key={index} className="border border-white/10" />
        ))}
      </div>
      <div className="absolute top-1/2 left-1/2 h-[78%] w-[52%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed border-white/60" />
    </div>
  )
}

export function CameraView({ onBack, onImport, onUseFile }: CameraViewProps) {
  const { t } = useTranslation()
  const camera = useCamera(true)
  const { capture } = camera
  const [countdown, setCountdown] = useState<number | null>(null)
  const [delay, setDelay] = useState<(typeof COUNTDOWN_OPTIONS)[number]>(0)
  const [captured, setCaptured] = useState<{ file: File; url: string } | null>(null)

  useEffect(() => {
    if (!captured) {
      return
    }
    const url = captured.url
    return () => URL.revokeObjectURL(url)
  }, [captured])

  const takePhoto = useCallback(async () => {
    const file = await capture()
    if (!file) {
      return
    }
    setCaptured({ file, url: URL.createObjectURL(file) })
  }, [capture])

  useEffect(() => {
    if (countdown === null) {
      return
    }
    if (countdown === 0) {
      setCountdown(null)
      void takePhoto()
      return
    }
    const timer = window.setTimeout(() => {
      setCountdown((value) => (value === null ? null : value - 1))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [countdown, takePhoto])

  const startCapture = (): void => {
    if (captured || camera.status !== 'ready') {
      return
    }
    if (delay === 0) {
      void takePhoto()
    } else {
      setCountdown(delay)
    }
  }

  const hasCameraError =
    camera.status === 'denied' || camera.status === 'unavailable' || camera.status === 'error'
  const errorMessage = camera.errorCode ? t(`camera.errors.${camera.errorCode}`) : null

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-8">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label={t('common.backHome')} onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
        </Button>
        <div>
          <h1 className="text-lg font-semibold">{t('camera.title')}</h1>
          <p className="text-xs text-muted-foreground">{t('camera.subtitle')}</p>
        </div>
      </div>

      {hasCameraError ? (
        <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-4 rounded-2xl border bg-muted/30 px-6 text-center">
          <CameraOff className="size-10 text-muted-foreground" aria-hidden="true" />
          <p className="max-w-sm text-sm text-muted-foreground">{errorMessage}</p>
          <div className="flex gap-2">
            {camera.errorCode === 'busy' || camera.errorCode === 'unknown' ? (
              <Button variant="outline" onClick={camera.retry}>
                <RefreshCw aria-hidden="true" />
                {t('camera.retry')}
              </Button>
            ) : null}
            <Button onClick={onImport}>
              <ImagePlus aria-hidden="true" />
              {t('home.import')}
            </Button>
            <Button variant="outline" onClick={onBack}>
              {t('common.backHome')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-neutral-950">
          <video
            ref={camera.videoRef}
            autoPlay
            muted
            playsInline
            aria-label={t('camera.preview')}
            className={cn(
              'h-full w-full object-cover',
              camera.mirror && '-scale-x-100',
              captured && 'invisible'
            )}
          />
          {captured ? (
            <img
              src={captured.url}
              alt={t('camera.capturedPreview')}
              className="absolute inset-0 h-full w-full bg-neutral-950 object-contain"
            />
          ) : (
            <>
              <CameraGuides />
              {camera.status === 'requesting' ? (
                <div className="absolute inset-0 grid place-items-center bg-black/50 text-sm text-white">
                  {t('camera.starting')}
                </div>
              ) : null}
              {countdown !== null ? (
                <div className="absolute inset-0 grid place-items-center bg-black/30 text-7xl font-semibold text-white">
                  {countdown === 0 ? '📸' : countdown}
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      {!hasCameraError ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {camera.devices.length > 1 ? (
                <select
                  aria-label={t('camera.device')}
                  value={camera.deviceId ?? ''}
                  onChange={(event) => camera.selectDevice(event.target.value || null)}
                  className="h-9 rounded-md border bg-background px-2 text-xs"
                >
                  <option value="">{t('camera.defaultDevice')}</option>
                  {camera.devices.map((device, index) => (
                    <option key={device.deviceId} value={device.deviceId}>
                      {device.label || t('camera.deviceN', { n: index + 1 })}
                    </option>
                  ))}
                </select>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                onClick={camera.toggleMirror}
                aria-pressed={camera.mirror}
                disabled={Boolean(captured)}
              >
                <FlipHorizontal2 aria-hidden="true" />
                {camera.mirror ? t('camera.mirrorOn') : t('camera.mirrorOff')}
              </Button>
            </div>

            <div
              className="flex items-center gap-1 rounded-lg bg-muted p-1"
              role="group"
              aria-label={t('camera.countdown')}
            >
              {COUNTDOWN_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={delay === option}
                  onClick={() => setDelay(option)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs transition-colors',
                    delay === option
                      ? 'bg-background font-medium shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {option === 0 ? t('camera.off') : t('camera.seconds', { n: option })}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            {captured ? (
              <>
                <Button variant="outline" onClick={() => setCaptured(null)}>
                  <RotateCcw aria-hidden="true" />
                  {t('camera.retake')}
                </Button>
                <Button onClick={() => onUseFile(captured.file)}>
                  <Check aria-hidden="true" />
                  {t('camera.use')}
                </Button>
              </>
            ) : (
              <Button
                size="lg"
                aria-label={t('camera.shoot')}
                className="size-16 rounded-full"
                disabled={camera.status !== 'ready' || countdown !== null}
                onClick={startCapture}
              >
                <Camera className="size-6" aria-hidden="true" />
              </Button>
            )}
          </div>

          <div className="text-center">
            <Button variant="link" size="sm" onClick={onImport}>
              {t('camera.switchToImport')}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}
