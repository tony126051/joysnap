import { useEditorStore } from '@/stores/editorStore'
import { BackgroundSettings } from './BackgroundSettings'
import { BrushSettings } from './BrushSettings'
import { CutoutControls } from './CutoutControls'

export function CutoutPanel() {
  const enabled = useEditorStore((state) => state.cutout.enabled)

  return (
    <div className="space-y-5">
      <CutoutControls />
      {enabled ? (
        <>
          <BrushSettings />
          <BackgroundSettings />
        </>
      ) : null}
    </div>
  )
}
