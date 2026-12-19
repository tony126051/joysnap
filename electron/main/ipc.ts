import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { IPC, type OpenedImageFile, type SaveImageRequest } from '../../src/types/ipc'
import { IMAGE_EXTENSIONS, mimeTypeFromFileName } from '../../src/types/image'
import { currentMenuLanguage, setMenuLanguage } from './menu'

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
    const isChinese = currentMenuLanguage() === 'zh-TW'
    const options: Electron.OpenDialogOptions = {
      title: isChinese ? '開啟照片' : 'Open Image',
      properties: ['openFile'],
      filters: [
        { name: isChinese ? '圖片' : 'Images', extensions: [...IMAGE_EXTENSIONS] },
        { name: isChinese ? '所有檔案' : 'All Files', extensions: ['*'] }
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
      mimeType: mimeTypeFromFileName(name),
      data: new Uint8Array(data)
    }
  })

  ipcMain.handle(
    IPC.saveImageDialog,
    async (event, request: SaveImageRequest): Promise<string | null> => {
      const filter = SAVE_FILTERS[request.mimeType]
      if (!filter || !(request.data instanceof Uint8Array)) {
        throw new Error('Invalid save request')
      }

      const window = event.sender ? BrowserWindow.fromWebContents(event.sender) : null
      const isChinese = currentMenuLanguage() === 'zh-TW'
      const options: Electron.SaveDialogOptions = {
        title: isChinese ? '另存新檔' : 'Save As',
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
