import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useEditorStore } from '@/stores/editorStore'
import { SliderRow } from './controls'

export function BrushSettings() {
  const { t } = useTranslation()
  const brush = useEditorStore((state) => state.brush)
  const setBrush = useEditorStore((state) => state.setBrush)

  const modes = [
    { mode: 'off', label: t('cutout.brushOff') },
    { mode: 'restore', label: t('cutout.brushRestore') },
    { mode: 'erase', label: t('cutout.brushErase') }
  ] as const

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">{t('cutout.brush')}</p>
      <div className="grid grid-cols-3 gap-1">
        {modes.map(({ mode, label }) => (
          <Button
            key={mode}
            size="sm"
            variant={brush.mode === mode ? 'default' : 'outline'}
            onClick={() => setBrush({ mode })}
          >
            {label}
          </Button>
        ))}
      </div>
      {brush.mode !== 'off' ? (
        <>
          <SliderRow
            label={t('cutout.brushSize')}
            value={brush.size}
            min={5}
            max={120}
            display={`${brush.size}px`}
            onChange={(size) => setBrush({ size })}
          />
          <SliderRow
            label={t('cutout.brushHardness')}
            value={Math.round(brush.hardness * 100)}
            min={0}
            max={100}
            display={`${Math.round(brush.hardness * 100)}%`}
            onChange={(value) => setBrush({ hardness: value / 100 })}
          />
          <p className="text-[10px] text-muted-foreground">{t('cutout.brushKeyboardHint')}</p>
        </>
      ) : null}
    </div>
  )
}
