import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { IPC, type OpenedImageFile, type SaveImageRequest } from '../../src/types/ipc'
import { setMenuLanguage } from './menu'

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif']
const MIME_BY_EXTENSION: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
  '.heif': 'image/heif'
}
const SAVE_FILTERS: Record<SaveImageRequest['mimeType'], { name: string; extensions: string[] }> = {
  'image/png': { name: 'PNG', extensions: ['png'] },
  'image/jpeg': { name: 'JPEG', extensions: ['jpg', 'jpeg'] },
  'image/webp': { name: 'WebP', extensions: ['webp'] }
}

export function registerIpcHandlers(): void {
  ipcMain.handle(IPC.ping, () => 'pong')

  ipcMain.handle(IPC.getVersion, () => app.getVersion())

  ipcMain.on(IPC.setLanguage, (_event, language: unknown) => {
    if (language === 'zh-TW' || language === 'en') {
      setMenuLanguage(language)
    }
  })

  ipcMain.handle(IPC.openImageDialog, async (event): Promise<OpenedImageFile | null> => {
    const window = event.sender ? BrowserWindow.fromWebContents(event.sender) : null
    const options: Electron.OpenDialogOptions = {
      title: '開啟照片',
      properties: ['openFile'],
      filters: [
        { name: '圖片', extensions: IMAGE_EXTENSIONS },
        { name: '所有檔案', extensions: ['*'] }
      ]
    }
    const result = window
      ? await dialog.showOpenDialog(window, options)
      : await dialog.showOpenDialog(options)

    const filePath = result.filePaths[0]
    if (result.canceled || !filePath) {
      return null
    }

    const name = basename(filePath)
    const data = await readFile(filePath)
    return {
      path: filePath,
      name,
      mimeType: MIME_BY_EXTENSION[extname(name).toLowerCase()] ?? 'application/octet-stream',
      data: new Uint8Array(data)
    }
  })

  ipcMain.handle(
    IPC.saveImageDialog,
    async (event, request: SaveImageRequest): Promise<string | null> => {
      const filter = SAVE_FILTERS[request.mimeType]
      if (!filter || !(request.data instanceof Uint8Array)) {
        throw new Error('無效的存檔請求')
      }

      const window = event.sender ? BrowserWindow.fromWebContents(event.sender) : null
      const options: Electron.SaveDialogOptions = {
        title: '另存新檔',
        defaultPath: request.defaultName,
        filters: [filter]
      }
      const result = window
        ? await dialog.showSaveDialog(window, options)
        : await dialog.showSaveDialog(options)

      if (result.canceled || !result.filePath) {
        return null
      }

      await writeFile(result.filePath, Buffer.from(request.data))
      return result.filePath
    }
  )
}
