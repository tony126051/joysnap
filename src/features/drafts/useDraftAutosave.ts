import { useEffect } from 'react'
import { useEditorStore } from '@/stores/editorStore'
import { getActiveDraftId, saveDraft, serializeDraft } from './draft'

const AUTOSAVE_DELAY_MS = 2000

export function useDraftAutosave(): void {
  useEffect(() => {
    let timer: number | null = null

    const unsubscribe = useEditorStore.subscribe((state) => {
      if (!state.source) {
        return
      }
      if (timer !== null) {
        window.clearTimeout(timer)
      }
      timer = window.setTimeout(() => {
        timer = null
        const state = useEditorStore.getState()
        const draftId = getActiveDraftId()
        if (!state.source || !draftId) {
          return
        }
        const draft = serializeDraft(state, draftId, state.source.name)
        if (draft) {
          void saveDraft(draft).catch((error: unknown) => {
            console.warn('Draft autosave failed', error)
          })
        }
      }, AUTOSAVE_DELAY_MS)
    })

    return () => {
      unsubscribe()
      if (timer !== null) {
        window.clearTimeout(timer)
      }
    }
  }, [])
}
