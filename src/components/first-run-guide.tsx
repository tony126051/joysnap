import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

const STORAGE_KEY = 'joysnap-guide-dismissed'

export function FirstRunGuide() {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(() => localStorage.getItem(STORAGE_KEY) !== '1')

  if (!visible) {
    return null
  }

  const dismiss = (): void => {
    localStorage.setItem(STORAGE_KEY, '1')
    setVisible(false)
  }

  const steps = [t('guide.step1'), t('guide.step2'), t('guide.step3')]

  return (
    <section
      aria-label={t('guide.title')}
      className="mb-8 w-full rounded-2xl border bg-muted/30 p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{t('guide.title')}</p>
        <Button size="sm" variant="ghost" onClick={dismiss}>
          {t('guide.dismiss')}
        </Button>
      </div>
      <ol className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step} className="flex items-center gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </section>
  )
}
