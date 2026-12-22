import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { Header } from '../components/layout/Header'
import { ToastProvider, useToast } from '../components/ui/toast'
import { CameraView } from '../features/capture/CameraView'
import { DraftBanner } from '../features/drafts/DraftBanner'
import {
  beginDraft,
  clearDrafts,
  deleteDraft,
  listDrafts,
  loadDraft,
  loadLatestDraft,
  materializeDraft,
  setActiveDraftId,
  type DraftRecord,
  type DraftSummary
} from '../features/drafts/draft'
import { useDraftAutosave } from '../features/drafts/useDraftAutosave'
import { normalizeBackground } from '../features/background/types'
import { ImageLoadError, loadImageSource, type LoadedImage } from '../features/import/imageFile'
import { useEditorStore, clearHistory } from '../stores/editorStore'
import { EditorView } from './views/EditorView'
import { ExportDialog } from './views/ExportDialog'
import { HomeView } from './views/HomeView'

type View = 'home' | 'capture' | 'editor'

function AppContent() {
  const { t } = useTranslation()
  const [view, setView] = useState<View>('home')
  const [exportOpen, setExportOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const [pendingDraft, setPendingDraft] = useState<DraftRecord | null>(null)
  const [drafts, setDrafts] = useState<DraftSummary[]>([])
  const [restoringDraft, setRestoringDraft] = useState(false)
  const setSource = useEditorStore((state) => state.setSource)
  const { toast } = useToast()
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  useDraftAutosave()

  const refreshDrafts = useCallback(async () => {
    try {
      setDrafts(await listDrafts())
    } catch (error) {
      console.warn('Draft list failed', error)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    loadLatestDraft()
      .then((draft) => {
        if (!cancelled && draft) {
          setPendingDraft(draft)
        }
      })
      .catch((error: unknown) => {
        console.warn('Draft restore failed', error)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (view === 'home') {
      void refreshDrafts()
    }
  }, [view, refreshDrafts])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    mainRef.current?.focus()
  }, [view])

  const showSource = useCallback(
    (loaded: LoadedImage) => {
      beginDraft()
      setSource(loaded)
      clearHistory()
      setPendingDraft(null)
      setView('editor')
      toast(t('toast.photoLoaded'), loaded.name)
    },
    [setSource, t, toast]
  )

  const handleFile = useCallback(
    async (file: File) => {
      setImporting(true)
      try {
        const loaded = await loadImageSource(file)
        showSource(loaded)
      } catch (error) {
        const message =
          error instanceof ImageLoadError ? t(`errors.${error.code}`) : t('toast.unknownError')
        toast(t('toast.photoLoadFailed'), message)
      } finally {
        setImporting(false)
      }
    },
    [showSource, t, toast]
  )

  const handleNativeImport = useCallback(async () => {
    try {
      const opened = await window.joysnap.openImageDialog()
      if (!opened) {
        return
      }
      const file = new File([Uint8Array.from(opened.data)], opened.name, {
        type: opened.mimeType
      })
      await handleFile(file)
    } catch {
      toast(t('toast.fileOpenFailed'), t('toast.fileReadError'))
    }
  }, [handleFile, t, toast])

  const continueDraft = useCallback(
    async (draft: DraftRecord | null = pendingDraft) => {
      if (!draft) {
        return
      }
      setRestoringDraft(true)
      try {
        setActiveDraftId(draft.id)
        const { source, backgroundImage } = await materializeDraft(draft)
        const current = useEditorStore.getState()
        current.source?.bitmap.close()
        current.backgroundImage?.close()
        useEditorStore.setState({
          source,
          crop: draft.crop,
          mask: draft.mask,
          localMasks: draft.localMasks ?? [],
          cutout: {
            ...draft.cutout,
            status: draft.mask ? 'ready' : 'idle',
            progress: 0,
            errorCode: null
          },
          background: normalizeBackground(draft.background),
          backgroundImage,
          brush: draft.brush,
          adjustments: draft.adjustments,
          filterId: draft.filterId,
          exportSettings: draft.exportSettings
        })
        clearHistory()
        setPendingDraft(null)
        setView('editor')
      } catch {
        toast(t('toast.photoLoadFailed'), t('toast.unknownError'))
      } finally {
        setRestoringDraft(false)
      }
    },
    [pendingDraft, t, toast]
  )

  const discardDraft = useCallback(() => {
    // 保留草稿在清單中，只停止自動續用
    setActiveDraftId(null)
    setPendingDraft(null)
  }, [])

  const openDraft = useCallback(
    async (id: string) => {
      try {
        const draft = await loadDraft(id)
        if (draft) {
          await continueDraft(draft)
        }
      } catch {
        toast(t('toast.photoLoadFailed'), t('toast.unknownError'))
      }
    },
    [continueDraft, t, toast]
  )

  const removeDraft = useCallback(
    async (id: string) => {
      const target = drafts.find((draft) => draft.id === id)
      if (!window.confirm(t('draft.deleteConfirm', { name: target?.name ?? '' }))) {
        return
      }
      await deleteDraft(id).catch(() => undefined)
      if (pendingDraft?.id === id) {
        setPendingDraft(null)
      }
      await refreshDrafts()
    },
    [drafts, pendingDraft, refreshDrafts, t]
  )

  const clearLocalData = useCallback(async () => {
    if (!window.confirm(t('draft.clearConfirm'))) {
      return
    }
    await clearDrafts().catch(() => undefined)
    localStorage.removeItem('joysnap-guide-dismissed')
    setPendingDraft(null)
    setDrafts([])
    toast(t('draft.cleared'))
  }, [t, toast])

  useEffect(() => {
    return window.joysnap.onMenuAction((action) => {
      if (action === 'open-image') {
        void handleNativeImport()
      }
      if (action === 'save-image') {
        setExportOpen(true)
      }
    })
  }, [handleNativeImport])

  useEffect(() => {
    return window.joysnap.onRecentFile((opened) => {
      const file = new File([Uint8Array.from(opened.data)], opened.name, {
        type: opened.mimeType
      })
      void handleFile(file)
    })
  }, [handleFile])

  useEffect(() => {
    const onPaste = (event: ClipboardEvent): void => {
      const item = Array.from(event.clipboardData?.items ?? []).find((entry) =>
        entry.type.startsWith('image/')
      )
      const file = item?.getAsFile()
      if (file) {
        void handleFile(file)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleFile])

  const handleDragOver = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file) {
      void handleFile(file)
    }
  }

  return (
    <div className="flex min-h-full flex-col" onDragOver={handleDragOver} onDrop={handleDrop}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        {t('a11y.skipToContent')}
      </a>
      <Header />
      <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        {view === 'home' ? (
          <>
            {pendingDraft ? (
              <DraftBanner
                busy={restoringDraft}
                onContinue={() => void continueDraft()}
                onDiscard={() => void discardDraft()}
              />
            ) : null}
            <HomeView
              onOpenCamera={() => setView('capture')}
              onImport={handleNativeImport}
              onSelectFile={handleFile}
              onClearLocalData={() => void clearLocalData()}
              drafts={drafts}
              onOpenDraft={(id) => void openDraft(id)}
              onDeleteDraft={(id) => void removeDraft(id)}
            />
          </>
        ) : null}
        {view === 'capture' ? (
          <CameraView
            onBack={() => setView('home')}
            onImport={handleNativeImport}
            onUseFile={handleFile}
          />
        ) : null}
        {view === 'editor' ? (
          <EditorView
            onBack={() => setView('home')}
            onImport={handleNativeImport}
            onExport={() => setExportOpen(true)}
          />
        ) : null}
      </main>

      {importing ? (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-background/60 backdrop-blur-sm"
          aria-live="polite"
          aria-busy="true"
        >
          <div className="flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm shadow-lg">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {t('toast.importStarted')}
          </div>
        </div>
      ) : null}

      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </div>
  )
}

export function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  )
}
