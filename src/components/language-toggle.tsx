import { useTranslation } from 'react-i18next'
import { currentLanguage, setLanguage, type AppLanguage } from '@/i18n'

const OPTIONS: Array<{ language: AppLanguage; labelKey: 'zhTW' | 'zhCN' | 'en' | 'ja' }> = [
  { language: 'zh-TW', labelKey: 'zhTW' },
  { language: 'zh-CN', labelKey: 'zhCN' },
  { language: 'en', labelKey: 'en' },
  { language: 'ja', labelKey: 'ja' }
]

export function LanguageToggle() {
  const { t } = useTranslation()
  const language = currentLanguage()

  return (
    <select
      aria-label={t('language.switchTo')}
      value={language}
      onChange={(event) => setLanguage(event.target.value as AppLanguage)}
      className="h-8 rounded-md border bg-background px-2 text-xs"
    >
      {OPTIONS.map((option) => (
        <option key={option.language} value={option.language}>
          {t(`language.${option.labelKey}`)}
        </option>
      ))}
    </select>
  )
}
