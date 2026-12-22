import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import '@/i18n'
import { ToastProvider } from '@/components/ui/toast'
import { GALLERY_BACKGROUNDS } from '@/features/background/gallery'
import { DEFAULT_BACKGROUND } from '@/features/background/types'
import en from '@/i18n/en'
import ja from '@/i18n/ja'
import zhCN from '@/i18n/zh-CN'
import zhTW from '@/i18n/zh-TW'
import { useEditorStore } from '@/stores/editorStore'
import { BackgroundSettings } from './BackgroundSettings'

beforeEach(() => {
  useEditorStore.setState({ background: DEFAULT_BACKGROUND, backgroundImage: null })
  useEditorStore.temporal.getState().clear()
})

function renderSettings() {
  return render(
    <ToastProvider>
      <BackgroundSettings />
    </ToastProvider>
  )
}

describe('BackgroundSettings gallery', () => {
  it('shows every procedural preset when the gallery mode is selected', async () => {
    const user = userEvent.setup()
    renderSettings()

    await user.click(screen.getByRole('button', { name: '圖庫' }))

    const group = screen.getByRole('group', { name: '圖庫' })
    expect(within(group).getAllByRole('button')).toHaveLength(GALLERY_BACKGROUNDS.length)
    expect(GALLERY_BACKGROUNDS.length).toBeGreaterThanOrEqual(8)
    expect(within(group).getByRole('button', { name: '極光' })).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: '紙花' })).toBeInTheDocument()
  })

  it('marks the active background mode with aria-pressed', async () => {
    const user = userEvent.setup()
    renderSettings()

    const transparent = screen.getByRole('button', { name: '透明' })
    const gallery = screen.getByRole('button', { name: '圖庫' })
    expect(transparent).toHaveAttribute('aria-pressed', 'true')
    expect(gallery).toHaveAttribute('aria-pressed', 'false')

    await user.click(gallery)
    expect(gallery).toHaveAttribute('aria-pressed', 'true')
    expect(transparent).toHaveAttribute('aria-pressed', 'false')
  })

  it('stores the selected preset in the background state', async () => {
    const user = userEvent.setup()
    renderSettings()

    await user.click(screen.getByRole('button', { name: '圖庫' }))
    await user.click(screen.getByRole('button', { name: '散景' }))

    expect(useEditorStore.getState().background).toMatchObject({
      mode: 'gallery',
      galleryId: 'bokeh'
    })
    expect(screen.getByRole('button', { name: '散景' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '極光' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders preset names in all four languages', () => {
    for (const resources of [zhTW, zhCN, en, ja]) {
      expect(resources.cutout.backgrounds.gallery.length).toBeGreaterThan(0)
      for (const preset of GALLERY_BACKGROUNDS) {
        expect(resources.cutout.gallery[preset.id].length, preset.id).toBeGreaterThan(0)
      }
    }
  })
})
