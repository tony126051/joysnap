import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { DraftSummary } from './draft'

interface DraftListProps {
  drafts: DraftSummary[]
  onOpen: (id: string) => void
  onDelete: (id: string) => void
}

export function DraftList({ drafts, onOpen, onDelete }: DraftListProps) {
  const { t } = useTranslation()

  if (drafts.length === 0) {
    return null
  }

  return (
    <section className="mt-10 w-full" aria-label={t('draft.listTitle')}>
      <h2 className="mb-2 text-sm font-medium">{t('draft.listTitle')}</h2>
      <ul className="space-y-1">
        {drafts.map((draft) => (
          <li
            key={draft.id}
            className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2"
          >
            <button
              type="button"
              className="flex flex-1 flex-col items-start text-left"
              aria-label={t('draft.openNamed', { name: draft.name })}
              onClick={() => onOpen(draft.id)}
            >
              <span className="text-sm">{draft.name}</span>
              <span className="text-[11px] text-muted-foreground">
                {new Date(draft.updatedAt).toLocaleString()} · {draft.sourceName}
              </span>
            </button>
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={t('draft.deleteNamed', { name: draft.name })}
              onClick={() => onDelete(draft.id)}
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
