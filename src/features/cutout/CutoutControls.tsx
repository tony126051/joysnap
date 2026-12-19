import { useTranslation } from 'react-i18next'
import { Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useEditorStore } from '@/stores/editorStore'
import { cancelSegmentation } from './segmentationClient'
import { useBackgroundRemoval } from './useBackgroundRemoval'

export function CutoutControls() {
  const { t } = useTranslation()
  const source = useEditorStore((state) => state.source)
  const mask = useEditorStore((state) => state.mask)
  const cutout = useEditorStore((state) => state.cutout)
  const setCutout = useEditorStore((state) => state.setCutout)
  const { run, running } = useBackgroundRemoval()

  return (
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
        <p className="text-[11px] text-destructive">
          {cutout.errorCode ? t(`cutout.errors.${cutout.errorCode}`) : t('cutout.failed')}
        </p>
      ) : null}
      {cutout.status === 'ready' && mask ? (
        <p className="text-[11px] text-muted-foreground">
          {t('cutout.maskSize', { width: mask.width, height: mask.height })}
        </p>
      ) : null}
    </div>
  )
}
