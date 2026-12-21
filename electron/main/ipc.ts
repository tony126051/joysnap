import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import {
  IPC,
  type OpenedImageFile,
  type SaveBatchImagesRequest,
  type SaveImageRequest
} from '../../src/types/ipc'
import { IMAGE_EXTENSIONS, mimeTypeFromFileName } from '../../src/types/image'
import {
  currentMenuLanguage,
  refreshApplicationMenu,
  setMenuLanguage,
  type MenuLanguage
} from './menu'
import { addRecentFile } from './recentFiles'

const SAVE_FILTERS: Record<SaveImageRequest['mimeType'], { name: string; extensions: string[] }> = {
  'image/png': { name: 'PNG', extensions: ['png'] },
  'image/jpeg': { name: 'JPEG', extensions: ['jpg', 'jpeg'] },
  'image/webp': { name: 'WebP', extensions: ['webp'] }
}

const MENU_LANGUAGES: MenuLanguage[] = ['zh-TW', 'zh-CN', 'en', 'ja']

interface DialogMessages {
  openImage: string
  images: string
  allFiles: string
  saveAs: string
  chooseFolder: string
}

const DIALOG_MESSAGES: Record<MenuLanguage, DialogMessages> = {
  'zh-TW': {
    openImage: '開啟照片',
    images: '圖片',
    allFiles: '所有檔案',
    saveAs: '另存新檔',
    chooseFolder: '選擇匯出資料夾'
  },
  'zh-CN': {
    openImage: '打开照片',
    images: '图片',
    allFiles: '所有文件',
    saveAs: '另存为',
    chooseFolder: '选择导出文件夹'
  },
  en: {
    openImage: 'Open Image',
    images: 'Images',
    allFiles: 'All Files',
    saveAs: 'Save As',
    chooseFolder: 'Choose Export Folder'
  },
  ja: {
    openImage: '画像を開く',
    images: '画像',
    allFiles: 'すべてのファイル',
    saveAs: '名前を付けて保存',
    chooseFolder: '書き出しフォルダーを選択'
  }
}

/** 只取檔名並避免同名覆蓋（路徑由原生對話框決定，不接受 renderer 指定的資料夾） */
function uniqueFileName(name: string, used: Set<string>): string {
  const original = basename(name)
  const extension = extname(original)
  const stem = original.slice(0, original.length - extension.length)
  let candidate = original
  let index = 2
  while (used.has(candidate)) {
    candidate = `${stem}-${index}${extension}`
    index += 1
  }
  used.add(candidate)
  return candidate
}

export function registerIpcHandlers(): void {
  ipcMain.handle(IPC.ping, () => 'pong')

  ipcMain.handle(IPC.getVersion, () => app.getVersion())

  ipcMain.on(IPC.setLanguage, (_event, language: unknown) => {
    if (typeof language === 'string' && MENU_LANGUAGES.includes(language as MenuLanguage)) {
      setMenuLanguage(language as MenuLanguage)
    }
  })

  ipcMain.handle(IPC.openImageDialog, async (event): Promise<OpenedImageFile | null> => {
    const window = event.sender ? BrowserWindow.fromWebContents(event.sender) : null
    const text = DIALOG_MESSAGES[currentMenuLanguage()]
    const options: Electron.OpenDialogOptions = {
      title: text.openImage,
      properties: ['openFile'],
      filters: [
        { name: text.images, extensions: [...IMAGE_EXTENSIONS] },
        { name: text.allFiles, extensions: ['*'] }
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
    addRecentFile(filePath)
    refreshApplicationMenu()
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
      const options: Electron.SaveDialogOptions = {
        title: DIALOG_MESSAGES[currentMenuLanguage()].saveAs,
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

  ipcMain.handle(
    IPC.saveBatchImages,
    async (event, request: SaveBatchImagesRequest): Promise<string[] | null> => {
      const files = request?.files
      if (!Array.isArray(files) || files.length === 0 || files.length > 32) {
        throw new Error('Invalid batch save request')
      }
      for (const file of files) {
        if (
          !file ||
          typeof file.name !== 'string' ||
          file.name.trim() === '' ||
          !(file.data instanceof Uint8Array)
        ) {
          throw new Error('Invalid batch save request')
        }
      }

      const window = event.sender ? BrowserWindow.fromWebContents(event.sender) : null
      const options: Electron.OpenDialogOptions = {
        title: DIALOG_MESSAGES[currentMenuLanguage()].chooseFolder,
        properties: ['openDirectory', 'createDirectory']
      }
      const result = window
        ? await dialog.showOpenDialog(window, options)
        : await dialog.showOpenDialog(options)

      const directory = result.filePaths[0]
      if (result.canceled || !directory) {
        return null
      }

      const used = new Set<string>()
      const saved: string[] = []
      for (const file of files) {
        const target = join(directory, uniqueFileName(file.name, used))
        await writeFile(target, Buffer.from(file.data))
        saved.push(target)
      }
      return saved
    }
  )
}
