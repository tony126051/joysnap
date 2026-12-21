import { app, BrowserWindow, dialog, net, protocol, shell } from 'electron'
import { appendFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { registerIpcHandlers } from './ipc'
import { attachContextMenu, createApplicationMenu, currentMenuLanguage } from './menu'
import { initRecentFiles } from './recentFiles'

const APP_SCHEME = 'app'
const APP_HOST = 'bundle'
const APP_INDEX_URL = `${APP_SCHEME}://${APP_HOST}/index.html`

const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
}

// 必須在 app ready 之前註冊；standard + secure 讓 app:// 有正常的 origin
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
  }
])

const hasSingleInstanceLock = app.requestSingleInstanceLock()

// 內建顯示的 GPU 行程在大量 canvas 操作後會嚴重卡頓，因此一律使用軟體渲染
app.disableHardwareAcceleration()

let mainWindow: BrowserWindow | null = null

function originOf(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

// app:// 在 Node 的 URL 中 origin 為 "null"，需明確比對 scheme 與 host
function isAppUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === `${APP_SCHEME}:` && parsed.host === APP_HOST
  } catch {
    return false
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

/**
 * 以自訂 app:// protocol 提供 Renderer，並加上 COOP/COEP 標頭，
 * 讓頁面成為 cross-origin isolated（WASM 多執行緒／SharedArrayBuffer 所需）。
 */
function registerAppProtocol(): void {
  const rendererRoot = join(__dirname, '../renderer')

  protocol.handle(APP_SCHEME, async (request) => {
    const url = new URL(request.url)
    if (url.host !== APP_HOST) {
      return new Response('Not found', { status: 404 })
    }

    const filePath = normalize(join(rendererRoot, decodeURIComponent(url.pathname)))
    if (filePath !== rendererRoot && !filePath.startsWith(rendererRoot + sep)) {
      return new Response('Not found', { status: 404 })
    }

    try {
      const response = await net.fetch(pathToFileURL(filePath).toString())
      const headers = new Headers(response.headers)
      const mimeType = CONTENT_TYPE_BY_EXTENSION[extname(filePath).toLowerCase()]
      if (mimeType) {
        headers.set('Content-Type', mimeType)
      }
      headers.set('Cross-Origin-Opener-Policy', 'same-origin')
      headers.set('Cross-Origin-Embedder-Policy', 'credentialless')
      return new Response(response.body, { status: response.status, headers })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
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

  attachContextMenu(mainWindow)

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
    const allowed =
      !app.isPackaged && devServerUrl ? originOf(url) === originOf(devServerUrl) : isAppUrl(url)
    if (!allowed) {
      event.preventDefault()
    }
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devServerUrl) {
    void mainWindow.loadURL(devServerUrl)
  } else {
    void mainWindow.loadURL(APP_INDEX_URL)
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

  void app.whenReady().then(async () => {
    registerAppProtocol()
    registerIpcHandlers()
    await initRecentFiles()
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
