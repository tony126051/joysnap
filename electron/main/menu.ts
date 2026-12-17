import { app, dialog, Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import { IPC, type MenuAction } from '../../src/types/ipc'

export type MenuLanguage = 'zh-TW' | 'en'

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
  if (language === 'zh-TW') {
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
  }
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

let explicitLanguage: MenuLanguage | null = null
let getWindowRef: (() => BrowserWindow | null) | null = null

function resolveLanguage(): MenuLanguage {
  if (explicitLanguage) {
    return explicitLanguage
  }
  return app.getLocale().toLowerCase().startsWith('zh') ? 'zh-TW' : 'en'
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
