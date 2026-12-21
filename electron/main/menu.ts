import { app, dialog, Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { IPC, type MenuAction, type OpenedImageFile } from '../../src/types/ipc'
import { mimeTypeFromFileName } from '../../src/types/image'
import { addRecentFile, clearRecentFiles, getRecentFiles, removeRecentFile } from './recentFiles'

export type MenuLanguage = 'zh-TW' | 'zh-CN' | 'en' | 'ja'

interface MenuMessages {
  file: string
  open: string
  openRecent: string
  noRecent: string
  clearRecent: string
  saveAs: string
  edit: string
  view: string
  window: string
  help: string
  about: string
  close: string
  quit: string
}

function messagesFor(language: MenuLanguage): MenuMessages {
  switch (language) {
    case 'zh-TW':
      return {
        file: '檔案',
        open: '開啟照片…',
        openRecent: '開啟最近使用…',
        noRecent: '沒有最近使用的檔案',
        clearRecent: '清除最近使用',
        saveAs: '另存新檔…',
        edit: '編輯',
        view: '檢視',
        window: '視窗',
        help: '說明',
        about: `關於 JoySnap ${app.getVersion()}`,
        close: '關閉',
        quit: '結束'
      }
    case 'zh-CN':
      return {
        file: '文件',
        open: '打开照片…',
        openRecent: '打开最近使用…',
        noRecent: '没有最近使用的文件',
        clearRecent: '清除最近使用',
        saveAs: '另存为…',
        edit: '编辑',
        view: '视图',
        window: '窗口',
        help: '帮助',
        about: `关于 JoySnap ${app.getVersion()}`,
        close: '关闭',
        quit: '退出'
      }
    case 'ja':
      return {
        file: 'ファイル',
        open: '画像を開く…',
        openRecent: '最近使ったファイルを開く…',
        noRecent: '最近使ったファイルはありません',
        clearRecent: '最近使ったファイルを消去',
        saveAs: '名前を付けて保存…',
        edit: '編集',
        view: '表示',
        window: 'ウィンドウ',
        help: 'ヘルプ',
        about: `JoySnap について ${app.getVersion()}`,
        close: '閉じる',
        quit: '終了'
      }
    default:
      return {
        file: 'File',
        open: 'Open Image…',
        openRecent: 'Open Recent…',
        noRecent: 'No recent files',
        clearRecent: 'Clear Recent',
        saveAs: 'Save As…',
        edit: 'Edit',
        view: 'View',
        window: 'Window',
        help: 'Help',
        about: `About JoySnap ${app.getVersion()}`,
        close: 'Close',
        quit: 'Quit'
      }
  }
}

let explicitLanguage: MenuLanguage | null = null
let getWindowRef: (() => BrowserWindow | null) | null = null

async function openRecentFile(filePath: string): Promise<void> {
  const window = getWindowRef?.() ?? null
  try {
    const name = basename(filePath)
    const data = await readFile(filePath)
    if (!window) {
      return
    }
    const file: OpenedImageFile = {
      path: filePath,
      name,
      mimeType: mimeTypeFromFileName(name),
      data: new Uint8Array(data)
    }
    window.webContents.send(IPC.openRecentFile, file)
    addRecentFile(filePath)
  } catch {
    removeRecentFile(filePath)
  }
  refreshApplicationMenu()
}

function recentSubmenu(text: MenuMessages): MenuItemConstructorOptions[] {
  const files = getRecentFiles()
  if (files.length === 0) {
    return [{ id: 'recent-empty', label: text.noRecent, enabled: false }]
  }
  return [
    ...files.map((file, index) => ({
      id: `recent-${index}`,
      label: basename(file),
      toolTip: file,
      click: () => {
        void openRecentFile(file)
      }
    })),
    { type: 'separator' as const },
    {
      id: 'recent-clear',
      label: text.clearRecent,
      click: () => {
        clearRecentFiles()
        refreshApplicationMenu()
      }
    }
  ]
}

function resolveLanguage(): MenuLanguage {
  if (explicitLanguage) {
    return explicitLanguage
  }
  const locale = app.getLocale().toLowerCase()
  if (locale.startsWith('ja')) {
    return 'ja'
  }
  if (locale.startsWith('zh')) {
    return /cn|sg|hans/.test(locale) ? 'zh-CN' : 'zh-TW'
  }
  return 'en'
}

function buildMenu(): void {
  const text = messagesFor(resolveLanguage())
  const isMac = process.platform === 'darwin'
  const sendMenuAction = (action: MenuAction): void => {
    getWindowRef?.()?.webContents.send(IPC.menuAction, action)
  }

  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? ([{ role: 'appMenu' }] as MenuItemConstructorOptions[]) : []),
    {
      label: text.file,
      submenu: [
        {
          label: text.open,
          accelerator: 'CmdOrCtrl+O',
          click: () => sendMenuAction('open-image')
        },
        { label: text.openRecent, submenu: recentSubmenu(text) },
        { type: 'separator' },
        {
          label: text.saveAs,
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => sendMenuAction('save-image')
        },
        { type: 'separator' },
        isMac ? { role: 'close', label: text.close } : { role: 'quit', label: text.quit }
      ]
    },
    { role: 'editMenu', label: text.edit },
    { role: 'viewMenu', label: text.view },
    { role: 'windowMenu', label: text.window },
    {
      label: text.help,
      submenu: [
        {
          label: text.about,
          click: () => {
            void dialog.showMessageBox({
              type: 'info',
              title: 'JoySnap',
              message: `JoySnap ${app.getVersion()}`,
              detail: `Electron ${process.versions.electron}\nChromium ${process.versions.chrome}\nNode.js ${process.versions.node}`
            })
          }
        }
      ]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

export function createApplicationMenu(getWindow: () => BrowserWindow | null): void {
  getWindowRef = getWindow
  buildMenu()
}

export function setMenuLanguage(language: MenuLanguage): void {
  explicitLanguage = language
  buildMenu()
}

export function currentMenuLanguage(): MenuLanguage {
  return resolveLanguage()
}

export function refreshApplicationMenu(): void {
  if (getWindowRef) {
    buildMenu()
  }
}

/** 右鍵選單：編輯欄位提供剪貼簿操作，其餘位置提供開啟／最近使用／匯出 */
export function attachContextMenu(window: BrowserWindow): void {
  window.webContents.on('context-menu', (_event, params) => {
    const text = messagesFor(resolveLanguage())
    const template: MenuItemConstructorOptions[] = []

    if (params.isEditable) {
      template.push(
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      )
    } else if (params.selectionText.trim().length > 0) {
      template.push({ role: 'copy' })
    }

    if (template.length > 0) {
      template.push({ type: 'separator' })
    }
    template.push(
      {
        label: text.open,
        click: () => window.webContents.send(IPC.menuAction, 'open-image')
      },
      { label: text.openRecent, submenu: recentSubmenu(text) },
      {
        label: text.saveAs,
        click: () => window.webContents.send(IPC.menuAction, 'save-image')
      }
    )

    Menu.buildFromTemplate(template).popup({ window })
  })
}
