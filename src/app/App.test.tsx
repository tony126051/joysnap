import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CROP } from '../features/editor/transform'
import { DEFAULT_EXPORT_SETTINGS } from '../features/export/presets'
import { ImageLoadError, loadImageSource, type LoadedImage } from '../features/import/imageFile'
import type * as ImageFileModule from '../features/import/imageFile'
import { useEditorStore } from '../stores/editorStore'
import type { JoySnapAPI } from '../types/ipc'
import { App } from './App'

vi.mock('../features/import/imageFile', async (importOriginal) => {
  const actual = await importOriginal<typeof ImageFileModule>()
  return { ...actual, loadImageSource: vi.fn() }
})

const fakeImage: LoadedImage = {
  name: 'avatar.png',
  mimeType: 'image/png',
  blob: new Blob(['x'], { type: 'image/png' }),
  bitmap: { width: 800, height: 800, close: vi.fn() } as unknown as ImageBitmap,
  width: 800,
  height: 800
}

function createApi(overrides: Partial<JoySnapAPI> = {}): JoySnapAPI {
  return {
    ping: vi.fn().mockResolvedValue('pong'),
    getVersion: vi.fn().mockResolvedValue('0.1.0'),
    setLanguage: vi.fn(),
    openImageDialog: vi.fn().mockResolvedValue(null),
    saveImageDialog: vi.fn().mockResolvedValue(null),
    onMenuAction: vi.fn().mockReturnValue(() => {}),
    ...overrides
  }
}

beforeEach(() => {
  window.joysnap = createApi()
  vi.mocked(loadImageSource).mockReset()
  vi.mocked(loadImageSource).mockResolvedValue(fakeImage)
  useEditorStore.setState({
    source: null,
    crop: DEFAULT_CROP,
    exportSettings: DEFAULT_EXPORT_SETTINGS
  })
  useEditorStore.temporal.getState().clear()
})

describe('App', () => {
  it('renders the home screen', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: '拍一張好看的大頭貼' })).toBeInTheDocument()
  })

  it('opens the camera view and falls back when no camera is available', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /使用相機拍攝/ }))

    expect(screen.getByRole('heading', { name: '相機拍攝' })).toBeInTheDocument()
    expect(await screen.findByText(/不支援相機/)).toBeInTheDocument()
  })

  it('offers import as a fallback when camera permission is denied', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockRejectedValue(new DOMException('denied', 'NotAllowedError')),
        enumerateDevices: vi
          .fn()
          .mockResolvedValue([{ kind: 'videoinput', deviceId: 'cam-1' } as MediaDeviceInfo])
      }
    })
    try {
      const user = userEvent.setup()
      render(<App />)

      await user.click(screen.getByRole('button', { name: /使用相機拍攝/ }))

      expect(await screen.findByText(/無法取得相機權限/)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /匯入照片/ })).toBeInTheDocument()
    } finally {
      delete (navigator as { mediaDevices?: unknown }).mediaDevices
    }
  })

  it('hides the camera entry when no camera is available', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(),
        enumerateDevices: vi.fn().mockResolvedValue([])
      }
    })
    try {
      render(<App />)
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: /使用相機拍攝/ })).not.toBeInTheDocument()
      )
    } finally {
      delete (navigator as { mediaDevices?: unknown }).mediaDevices
    }
  })

  it('imports a photo through the native dialog and opens the export dialog', async () => {
    window.joysnap = createApi({
      openImageDialog: vi.fn().mockResolvedValue({
        path: '/tmp/avatar.png',
        name: 'avatar.png',
        mimeType: 'image/png',
        data: new Uint8Array([1, 2, 3])
      })
    })
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /匯入照片/ }))

    expect(loadImageSource).toHaveBeenCalledOnce()
    expect(await screen.findByText(/800 × 800/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /匯出/ }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('匯出大頭貼')).toBeInTheDocument()
  })

  it('shows a toast when the image cannot be loaded', async () => {
    window.joysnap = createApi({
      openImageDialog: vi.fn().mockResolvedValue({
        path: '/tmp/broken.heic',
        name: 'broken.heic',
        mimeType: 'image/heic',
        data: new Uint8Array([1])
      })
    })
    vi.mocked(loadImageSource).mockRejectedValue(
      new ImageLoadError('HEIC_DECODE_FAILED', '無法解碼 HEIC 照片，檔案可能損毀或不受支援。')
    )
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /匯入照片/ }))

    expect(await screen.findByText('無法載入照片')).toBeInTheDocument()
    expect(screen.getAllByText(/無法解碼 HEIC/).length).toBeGreaterThan(0)
  })
})
