import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Circle,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  Focus,
  ImagePlus,
  Layers,
  Redo2,
  RotateCw,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Square,
  Undo2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CutoutPanel } from '@/features/cutout/CutoutPanel'
import { PureSignalPanel } from '@/features/denoise/PureSignalPanel'
import { LocalMasksPanel } from '@/features/masks/LocalMasksPanel'
import { AdjustmentsPanel } from '@/features/adjustments/AdjustmentsPanel'
import { HistorySlider } from '@/components/history-slider'
import { ASPECT_RATIOS } from '@/features/editor/transform'
import {
  historyTransactionHandlers,
  useEditorStore,
  useTemporalState,
  undoHistory,
  redoHistory
} from '@/stores/editorStore'

// Konva 體積較大，切成獨立 chunk，避免拖慢初始載入
const CropStage = lazy(() =>
  import('@/features/editor/CropStage').then((module) => ({ default: module.CropStage }))
)

interface EditorViewProps {
  onBack: () => void
  onImport: () => void
  onExport: () => void
}

export function EditorView({ onBack, onImport, onExport }: EditorViewProps) {
  const { t } = useTranslation()
  const source = useEditorStore((state) => state.source)
  const crop = useEditorStore((state) => state.crop)
  const setAspect = useEditorStore((state) => state.setAspect)
  const setScale = useEditorStore((state) => state.setScale)
  const setRotation = useEditorStore((state) => state.setRotation)
  const rotateQuarter = useEditorStore((state) => state.rotateQuarter)
  const flipH = useEditorStore((state) => state.flipH)
  const flipV = useEditorStore((state) => state.flipV)
  const resetCrop = useEditorStore((state) => state.resetCrop)
  const setMaskShape = useEditorStore((state) => state.setMaskShape)
  const compositionGuide = useEditorStore((state) => state.compositionGuide)
  const setCompositionGuide = useEditorStore((state) => state.setCompositionGuide)
  const canUndo = useTemporalState((state) => state.pastStates.length > 0)
  const canRedo = useTemporalState((state) => state.futureStates.length > 0)
  const [compare, setCompare] = useState(false)

  useEffect(() => {
    const isEditable = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) {
        return false
      }
      return (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      )
    }

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || isEditable(event.target)) {
        return
      }
      const focusedElement = document.activeElement
      const brushFocused =
        focusedElement instanceof HTMLElement &&
        focusedElement.getAttribute('role') === 'application'
      if (brushFocused && !event.metaKey && !event.ctrlKey && !event.altKey) {
        return
      }
      if (document.querySelector('[data-slot="dialog-content"]')) {
        return
      }
      if (event.code === 'Space') {
        event.preventDefault()
        setCompare(true)
        return
      }
      if (event.key.toLowerCase() === 'r' && !event.metaKey && !event.ctrlKey) {
        resetCrop()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redoHistory()
        } else {
          undoHistory()
        }
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'e') {
        event.preventDefault()
        onExport()
      }
    }

    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.code === 'Space') {
        setCompare(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [resetCrop, onExport])

  return (
    <div className="flex h-[calc(100vh-57px)] flex-col">
      <div className="flex items-center justify-between border-b px-6 py-2.5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label={t('common.backHome')} onClick={onBack}>
            <ArrowLeft aria-hidden="true" />
          </Button>
          <div>
            <p className="text-sm font-medium">{source ? source.name : t('editor.untitled')}</p>
            <p className="text-[11px] text-muted-foreground">
              {source
                ? `${source.width} × ${source.height} · ${source.mimeType}`
                : t('editor.desktopEditor')}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onImport}>
            <ImagePlus aria-hidden="true" />
            {t('common.import')}
          </Button>
          <Button onClick={onExport} disabled={!source}>
            <Download aria-hidden="true" />
            {t('common.export')}
          </Button>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-[1fr_340px]">
        <div className="relative min-h-[280px] overflow-hidden bg-muted/20 p-4">
          <Suspense
            fallback={
              <div className="grid h-full w-full place-items-center text-xs text-muted-foreground">
                {t('editor.loadingPreview')}
              </div>
            }
          >
            <CropStage compare={compare} />
          </Suspense>
          <p className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] text-muted-foreground">
            {t('editor.compareHint')}
          </p>
        </div>

        <aside className="overflow-y-auto border-t p-4 md:border-t-0 md:border-l">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('common.undo')}
                disabled={!canUndo}
                onClick={() => undoHistory()}
              >
                <Undo2 aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('common.redo')}
                disabled={!canRedo}
                onClick={() => redoHistory()}
              >
                <Redo2 aria-hidden="true" />
              </Button>
            </div>
            <span className="text-[11px] text-muted-foreground">
              {crop.aspect} · {Math.round(crop.scale * 100)}%
            </span>
          </div>

          <Tabs defaultValue="crop">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="crop">
                <Scissors aria-hidden="true" />
                {t('editor.crop')}
              </TabsTrigger>
              <TabsTrigger value="cutout">
                <Layers aria-hidden="true" />
                {t('editor.cutout')}
              </TabsTrigger>
              <TabsTrigger value="adjust">
                <SlidersHorizontal aria-hidden="true" />
                {t('editor.adjust')}
              </TabsTrigger>
              <TabsTrigger value="puresignal" title="PureSignal">
                <Sparkles aria-hidden="true" />
                {t('editor.pureSignalShort')}
              </TabsTrigger>
              <TabsTrigger value="masks">
                <Focus aria-hidden="true" />
                {t('editor.masks')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="crop" className="space-y-5 pt-4">
              <div className="space-y-2">
                <p className="text-xs font-medium">{t('editor.aspect')}</p>
                <div className="grid grid-cols-4 gap-1">
                  {ASPECT_RATIOS.map((aspect) => (
                    <Button
                      key={aspect}
                      size="sm"
                      variant={crop.aspect === aspect ? 'default' : 'outline'}
                      onClick={() => setAspect(aspect)}
                    >
                      {aspect}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span>{t('editor.zoom')}</span>
                  <span className="text-muted-foreground">{Math.round(crop.scale * 100)}%</span>
                </div>
                <HistorySlider
                  {...historyTransactionHandlers}
                  value={[crop.scale]}
                  min={0.5}
                  max={3}
                  step={0.01}
                  aria-label={t('editor.zoom')}
                  valueText={`${Math.round(crop.scale * 100)}%`}
                  onValueChange={(values) => setScale(values[0] ?? 1)}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span>{t('editor.rotate')}</span>
                  <span className="text-muted-foreground">{crop.rotation}°</span>
                </div>
                <HistorySlider
                  {...historyTransactionHandlers}
                  value={[crop.rotation]}
                  min={-45}
                  max={45}
                  step={1}
                  aria-label={t('editor.rotate')}
                  valueText={`${crop.rotation}°`}
                  onValueChange={(values) => setRotation(values[0] ?? 0)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={flipH}>
                  <FlipHorizontal2 aria-hidden="true" />
                  {t('editor.flipH')}
                </Button>
                <Button variant="outline" size="sm" onClick={flipV}>
                  <FlipVertical2 aria-hidden="true" />
                  {t('editor.flipV')}
                </Button>
                <Button variant="outline" size="sm" onClick={rotateQuarter}>
                  <RotateCw aria-hidden="true" />
                  {t('editor.rotate90')}
                </Button>
                <Button variant="outline" size="sm" onClick={resetCrop}>
                  <RotateCcw aria-hidden="true" />
                  {t('common.reset')}
                </Button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium">{t('editor.mask')}</p>
                <div className="grid grid-cols-2 gap-1">
                  <Button
                    size="sm"
                    variant={crop.maskShape === 'square' ? 'default' : 'outline'}
                    onClick={() => setMaskShape('square')}
                  >
                    <Square aria-hidden="true" />
                    {t('editor.square')}
                  </Button>
                  <Button
                    size="sm"
                    variant={crop.maskShape === 'circle' ? 'default' : 'outline'}
                    onClick={() => setMaskShape('circle')}
                  >
                    <Circle aria-hidden="true" />
                    {t('editor.circle')}
                  </Button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={compositionGuide}
                  onChange={(event) => setCompositionGuide(event.target.checked)}
                />
                {t('editor.compositionGuide')}
              </label>
            </TabsContent>

            <TabsContent value="cutout" className="pt-4">
              <CutoutPanel />
            </TabsContent>

            <TabsContent value="adjust" className="pt-4">
              <AdjustmentsPanel />
            </TabsContent>

            <TabsContent value="puresignal" className="pt-4">
              <PureSignalPanel />
            </TabsContent>

            <TabsContent value="masks" className="pt-4">
              <LocalMasksPanel />
            </TabsContent>
          </Tabs>
        </aside>
      </div>
    </div>
  )
}
