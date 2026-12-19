import { app, BrowserWindow, dialog, shell } from 'electron'
import { appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { registerIpcHandlers } from './ipc'
import { createApplicationMenu, currentMenuLanguage } from './menu'

const hasSingleInstanceLock = app.requestSingleInstanceLock()

let mainWindow: BrowserWindow | null = null

function originOf(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

async function logCrash(message: string): Promise<void> {
  const line = `[${new Date().toISOString()}] ${message}`
  console.error(line)
  try {
    await appendFile(join(app.getPath('userData'), 'crash.log'), `${line}\n`)
  } catch {
    // 記錄失敗時不影響 App
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 720,
    minHeight: 600,
    show: false,
    title: 'JoySnap',
    backgroundColor: '#faf8f5',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('unresponsive', () => {
    void logCrash('window unresponsive')
  })

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    void logCrash(`render-process-gone reason=${details.reason} exitCode=${details.exitCode}`)
    const isChinese = currentMenuLanguage() === 'zh-TW'
    void dialog
      .showMessageBox({
        type: 'error',
        title: 'JoySnap',
        message: isChinese ? '介面發生錯誤' : 'The interface crashed',
        detail: isChinese
          ? `原因：${details.reason}。可以重新載入，或結束應用程式。`
          : `Reason: ${details.reason}. You can reload or quit.`,
        buttons: isChinese ? ['重新載入', '結束'] : ['Reload', 'Quit']
      })
      .then(({ response }) => {
        if (response === 0) {
          mainWindow?.reload()
        } else {
          app.quit()
        }
      })
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // 不允許開啟新視窗；只把 http(s) 連結交給系統瀏覽器
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const devServerUrl = process.env['ELECTRON_RENDERER_URL']
    const allowedOrigin = devServerUrl ? originOf(devServerUrl) : null
    if (!allowedOrigin || originOf(url) !== allowedOrigin) {
      event.preventDefault()
    }
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devServerUrl) {
    void mainWindow.loadURL(devServerUrl)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('child-process-gone', (_event, details) => {
    void logCrash(
      `child-process-gone type=${details.type} reason=${details.reason} exitCode=${details.exitCode}`
    )
  })

  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  void app.whenReady().then(() => {
    registerIpcHandlers()
    createApplicationMenu(() => mainWindow)
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}
