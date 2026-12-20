import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useEditorStore } from '@/stores/editorStore'
import { TEMPLATE_IDS } from './types'

export function TemplatePanel() {
  const { t } = useTranslation()
  const template = useEditorStore((state) => state.template)
  const setTemplate = useEditorStore((state) => state.setTemplate)

  const supportsText = template.id === 'speech-bubble' || template.id === 'burst'

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-medium">{t('templates.title')}</p>
        <div className="grid grid-cols-2 gap-1">
          {TEMPLATE_IDS.map((id) => (
            <Button
              key={id}
              size="sm"
              variant={template.id === id ? 'default' : 'outline'}
              onClick={() => setTemplate({ id })}
            >
              {t(`templates.ids.${id}`)}
            </Button>
          ))}
        </div>
      </div>

      {supportsText ? (
        <div className="space-y-1.5">
          <label className="text-xs" htmlFor="template-text">
            {t('templates.text')}
          </label>
          <input
            id="template-text"
            value={template.text}
            maxLength={40}
            onChange={(event) => setTemplate({ text: event.target.value })}
            placeholder={t('templates.textPlaceholder')}
            className="h-8 w-full rounded-md border bg-background px-2 text-xs"
          />
        </div>
      ) : null}

      <p className="text-[11px] leading-relaxed text-muted-foreground">{t('templates.hint')}</p>
    </div>
  )
}
