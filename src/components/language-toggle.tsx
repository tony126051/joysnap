import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { currentLanguage, setLanguage } from '@/i18n'

export function LanguageToggle() {
  const { t } = useTranslation()
  const language = currentLanguage()

  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={t('language.switchTo')}
      onClick={() => setLanguage(language === 'en' ? 'zh-TW' : 'en')}
    >
      <Languages aria-hidden="true" />
      {language === 'en' ? 'EN' : '中'}
    </Button>
  )
}
