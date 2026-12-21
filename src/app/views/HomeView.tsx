import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, ImagePlus, Lock, Trash2 } from 'lucide-react'
import { FirstRunGuide } from '@/components/first-run-guide'
import { DraftList } from '@/features/drafts/DraftList'
import type { DraftSummary } from '@/features/drafts/draft'
import { IMAGE_EXTENSIONS } from '@/types/image'

interface HomeViewProps {
  onOpenCamera: () => void
  onImport: () => void
  onSelectFile: (file: File) => void
  onClearLocalData: () => void
  drafts: DraftSummary[]
  onOpenDraft: (id: string) => void
  onDeleteDraft: (id: string) => void
}

export function HomeView({
  onOpenCamera,
  onImport,
  onSelectFile,
  onClearLocalData,
  drafts,
  onOpenDraft,
  onDeleteDraft
}: HomeViewProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [hasCamera, setHasCamera] = useState(true)

  useEffect(() => {
    let cancelled = false
    const mediaDevices = navigator.mediaDevices
    if (!mediaDevices?.enumerateDevices) {
      setHasCamera(false)
      return
    }
    void mediaDevices
      .enumerateDevices()
      .then((devices) => {
        if (!cancelled) {
          setHasCamera(devices.some((device) => device.kind === 'videoinput'))
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center px-6 py-16">
      <FirstRunGuide />

      <div className="mb-10 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">{t('home.title')}</h1>
        <p className="mt-3 text-muted-foreground">{t('home.subtitle')}</p>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-2">
        {hasCamera ? (
          <button
            type="button"
            onClick={onOpenCamera}
            className="group flex flex-col items-start gap-3 rounded-2xl border bg-card p-6 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Camera className="size-5" aria-hidden="true" />
            </span>
            <span className="font-medium">{t('home.camera')}</span>
            <span className="text-xs text-muted-foreground">{t('home.cameraHint')}</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onImport}
          className="group flex flex-col items-start gap-3 rounded-2xl border bg-card p-6 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <ImagePlus className="size-5" aria-hidden="true" />
          </span>
          <span className="font-medium">{t('home.import')}</span>
          <span className="text-xs text-muted-foreground">{t('home.importHint')}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="mt-4 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        {t('home.pickFile')}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept={IMAGE_EXTENSIONS.map((extension) => `.${extension}`).join(',')}
        aria-label={t('home.fileInputLabel')}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            onSelectFile(file)
          }
          event.target.value = ''
        }}
      />

      <DraftList drafts={drafts} onOpen={onOpenDraft} onDelete={onDeleteDraft} />

      <div className="mt-8 flex items-center gap-4 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <Lock className="size-3.5" aria-hidden="true" />
          {t('home.privacy')}
        </p>
        <button
          type="button"
          onClick={onClearLocalData}
          className="flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          {t('draft.clear')}
        </button>
      </div>
    </div>
  )
}
