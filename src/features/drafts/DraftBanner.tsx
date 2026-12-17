import { useTranslation } from 'react-i18next'
import { History } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DraftBannerProps {
  busy: boolean
  onContinue: () => void
  onDiscard: () => void
}

export function DraftBanner({ busy, onContinue, onDiscard }: DraftBannerProps) {
  const { t } = useTranslation()

  return (
    <div className="mx-auto mt-6 flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-sm shadow-sm">
      <span className="flex items-center gap-2">
        <History className="size-4 text-primary" aria-hidden="true" />
        {t('draft.saved')}
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={onDiscard} disabled={busy}>
          {t('draft.restart')}
        </Button>
        <Button size="sm" onClick={onContinue} disabled={busy}>
          {busy ? t('common.loading') : t('draft.continue')}
        </Button>
      </div>
    </div>
  )
}
