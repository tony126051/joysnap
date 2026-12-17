import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LanguageToggle } from '../language-toggle'
import { ThemeToggle } from '../theme-toggle'
import { IpcStatus } from './IpcStatus'

export function Header() {
  const { t } = useTranslation()

  return (
    <header className="flex items-center justify-between border-b px-6 py-3">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-sm">
          <Sparkles className="size-4" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight">{t('common.appName')}</p>
          <p className="text-[11px] text-muted-foreground">{t('common.tagline')}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <IpcStatus />
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </header>
  )
}
