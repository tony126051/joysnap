import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { resolveAdjustments } from '@/features/adjustments/types'
import {
  buildExportFileName,
  MAX_EXPORT_SIZE,
  MIN_EXPORT_SIZE,
  renderExportImage
} from '@/features/export/exportImage'
import { EXPORT_PRESETS, EXTENSION_BY_MIME, type ExportSettings } from '@/features/export/presets'
import { useEditorStore } from '@/stores/editorStore'
import type { BatchImageFile, ImageMimeType } from '@/types/ipc'

interface ExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ExportDialog({ open, onOpenChange }: ExportDialogProps) {
  const { t } = useTranslation()
  const source = useEditorStore((state) => state.source)
  const crop = useEditorStore((state) => state.crop)
  const mask = useEditorStore((state) => state.mask)
  const cutout = useEditorStore((state) => state.cutout)
  const background = useEditorStore((state) => state.background)
  const backgroundImage = useEditorStore((state) => state.backgroundImage)
  const localMasks = useEditorStore((state) => state.localMasks)
  const adjustments = useEditorStore((state) => state.adjustments)
  const filterId = useEditorStore((state) => state.filterId)
  const settings = useEditorStore((state) => state.exportSettings)
  const setExportSettings = useEditorStore((state) => state.setExportSettings)
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [estimating, setEstimating] = useState(false)
  const [estimatedSize, setEstimatedSize] = useState<number | null>(null)
  const [batchSaving, setBatchSaving] = useState(false)
  const [batchPresetIds, setBatchPresetIds] = useState<string[]>(['social', 'resume'])

  const updateSettings = (partial: Partial<ExportSettings>): void => {
    setEstimatedSize(null)
    setExportSettings(partial)
  }

  const sizeValid =
    Number.isInteger(settings.width) &&
    Number.isInteger(settings.height) &&
    settings.width >= MIN_EXPORT_SIZE &&
    settings.height >= MIN_EXPORT_SIZE &&
    settings.width <= MAX_EXPORT_SIZE &&
    settings.height <= MAX_EXPORT_SIZE

  const exportInput = source
    ? {
        source,
        crop,
        mask,
        cutout,
        background,
        backgroundImage,
        localMasks,
        adjustments: resolveAdjustments(filterId, adjustments)
      }
    : null

  const handleSave = async (): Promise<void> => {
    if (!exportInput || saving || !sizeValid) {
      return
    }
    setSaving(true)
    try {
      const blob = await renderExportImage(exportInput, settings)
      const mimeType = blob.type as ImageMimeType
      const extension = EXTENSION_BY_MIME[mimeType] ?? 'png'
      const data = new Uint8Array(await blob.arrayBuffer())
      const savedPath = await window.joysnap.saveImageDialog({
        defaultName: buildExportFileName(new Date(), extension),
        mimeType,
        data
      })
      if (savedPath) {
        toast(t('export.saved'), savedPath)
        onOpenChange(false)
      }
    } catch (error) {
      toast(t('export.failed'), error instanceof Error ? error.message : t('toast.unknownError'))
    } finally {
      setSaving(false)
    }
  }

  const toggleBatchPreset = (id: string): void => {
    setBatchPresetIds((ids) =>
      ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id]
    )
  }

  const handleBatchSave = async (): Promise<void> => {
    const presets = EXPORT_PRESETS.filter((preset) => batchPresetIds.includes(preset.id))
    if (!exportInput || batchSaving || presets.length === 0) {
      return
    }
    setBatchSaving(true)
    try {
      const now = new Date()
      const files: BatchImageFile[] = []
      for (const preset of presets) {
        const blob = await renderExportImage(exportInput, {
          ...settings,
          presetId: preset.id,
          width: preset.width,
          height: preset.height
        })
        const mimeType = blob.type as ImageMimeType
        const extension = EXTENSION_BY_MIME[mimeType] ?? 'png'
        files.push({
          name: buildExportFileName(now, extension, preset.id),
          data: new Uint8Array(await blob.arrayBuffer())
        })
      }
      const saved = await window.joysnap.saveBatchImages({ files })
      if (saved) {
        toast(t('export.batchSaved', { count: saved.length }), saved[0])
        onOpenChange(false)
      }
    } catch (error) {
      toast(t('export.failed'), error instanceof Error ? error.message : t('toast.unknownError'))
    } finally {
      setBatchSaving(false)
    }
  }

  const handleEstimate = async (): Promise<void> => {
    if (!exportInput || estimating || !sizeValid) {
      return
    }
    setEstimating(true)
    try {
      const blob = await renderExportImage(exportInput, settings)
      setEstimatedSize(blob.size)
    } catch {
      setEstimatedSize(null)
    } finally {
      setEstimating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('export.title')}</DialogTitle>
          <DialogDescription>
            {t('export.description', { width: settings.width, height: settings.height })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {EXPORT_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                type="button"
                variant={settings.presetId === preset.id ? 'default' : 'outline'}
                className="h-auto flex-col items-start gap-0.5 px-3 py-2"
                onClick={() =>
                  updateSettings({
                    presetId: preset.id,
                    width: preset.width,
                    height: preset.height
                  })
                }
              >
                <span className="text-xs font-medium">{t(`export.presets.${preset.id}`)}</span>
                <span className="text-[10px] opacity-70">
                  {preset.width} × {preset.height}
                </span>
              </Button>
            ))}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium">{t('export.customSize')}</p>
            <div className="flex items-center gap-2">
              <label className="flex flex-1 items-center gap-2 text-xs">
                {t('export.width')}
                <input
                  type="number"
                  min={MIN_EXPORT_SIZE}
                  max={MAX_EXPORT_SIZE}
                  aria-label={t('export.width')}
                  value={settings.width}
                  onChange={(event) =>
                    updateSettings({
                      presetId: 'custom',
                      width: Number(event.target.value)
                    })
                  }
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                />
              </label>
              <label className="flex flex-1 items-center gap-2 text-xs">
                {t('export.height')}
                <input
                  type="number"
                  min={MIN_EXPORT_SIZE}
                  max={MAX_EXPORT_SIZE}
                  aria-label={t('export.height')}
                  value={settings.height}
                  onChange={(event) =>
                    updateSettings({
                      presetId: 'custom',
                      height: Number(event.target.value)
                    })
                  }
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                />
              </label>
            </div>
            {!sizeValid ? (
              <p className="text-[11px] text-destructive">
                {t('export.sizeHint', { min: MIN_EXPORT_SIZE, max: MAX_EXPORT_SIZE })}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium">{t('export.format')}</p>
            <Tabs
              value={settings.format}
              onValueChange={(value) => {
                if (value === 'png' || value === 'jpeg' || value === 'webp') {
                  updateSettings({ format: value })
                }
              }}
            >
              <TabsList className="w-full">
                <TabsTrigger value="png" className="flex-1">
                  PNG
                </TabsTrigger>
                <TabsTrigger value="jpeg" className="flex-1" disabled={settings.circular}>
                  JPEG
                </TabsTrigger>
                <TabsTrigger value="webp" className="flex-1" disabled={settings.circular}>
                  WebP
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {settings.circular ? (
              <p className="text-[11px] text-muted-foreground">{t('export.circularHint')}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span>{t('export.quality')}</span>
              <span className="text-muted-foreground">{settings.quality.toFixed(2)}</span>
            </div>
            <Slider
              value={[settings.quality * 100]}
              min={50}
              max={100}
              step={1}
              aria-label={t('export.quality')}
              valueText={settings.quality.toFixed(2)}
              disabled={settings.format === 'png' || settings.circular}
              onValueChange={(values) => updateSettings({ quality: (values[0] ?? 90) / 100 })}
            />
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              className="accent-primary"
              checked={settings.circular}
              onChange={(event) =>
                updateSettings({
                  circular: event.target.checked,
                  ...(event.target.checked ? { format: 'png' as const } : {})
                })
              }
            />
            {t('export.circular')}
          </label>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleEstimate()}
              disabled={!exportInput || !sizeValid || estimating}
            >
              {estimating ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {t('export.estimate')}
            </Button>
            {estimatedSize !== null ? (
              <span className="text-[11px] text-muted-foreground">
                {t('export.estimated', { size: formatBytes(estimatedSize) })}
              </span>
            ) : null}
          </div>

          <div className="space-y-2 rounded-md border p-2">
            <p className="text-xs font-medium">{t('export.batchTitle')}</p>
            <div className="grid grid-cols-2 gap-1">
              {EXPORT_PRESETS.map((preset) => (
                <label key={preset.id} className="flex items-center gap-1.5 text-[11px]">
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={batchPresetIds.includes(preset.id)}
                    onChange={() => toggleBatchPreset(preset.id)}
                  />
                  <span className="flex-1">{t(`export.presets.${preset.id}`)}</span>
                  <span className="text-muted-foreground">
                    {preset.width}×{preset.height}
                  </span>
                </label>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground">{t('export.batchHint')}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => void handleBatchSave()}
              disabled={!exportInput || batchSaving || batchPresetIds.length === 0}
            >
              {batchSaving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {batchSaving ? t('export.batchSaving') : t('export.batchSave')}
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => void handleSave()} disabled={!exportInput || saving || !sizeValid}>
            {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {saving ? t('export.saving') : t('export.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
