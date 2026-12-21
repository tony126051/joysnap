import { app, dialog, Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import { IPC, type MenuAction } from '../../src/types/ipc'

export type MenuLanguage = 'zh-TW' | 'zh-CN' | 'en' | 'ja'

interface MenuMessages {
  file: string
  open: string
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
