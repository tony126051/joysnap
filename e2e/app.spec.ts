import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import axe from 'axe-core'
import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Locator,
  type Page
} from '@playwright/test'

const OUTPUT_DIR = join(tmpdir(), 'joysnap-e2e')
mkdirSync(OUTPUT_DIR, { recursive: true })

function outputPath(name: string): string {
  return join(OUTPUT_DIR, name)
}

async function launchApp(
  extraArgs: string[] = []
): Promise<{ app: ElectronApplication; appWindow: Page }> {
  const app = await electron.launch({ args: [...extraArgs, '.'] })
  const appWindow = await app.firstWindow()
  return { app, appWindow }
}

async function mockSaveDialog(app: ElectronApplication, filePath: string): Promise<void> {
  await app.evaluate(async ({ dialog }, path) => {
    dialog.showSaveDialog = (async () => ({
      canceled: false,
      filePath: path
    })) as typeof dialog.showSaveDialog
  }, filePath)
}

async function mockOpenDirectoryDialog(app: ElectronApplication, directory: string): Promise<void> {
  await app.evaluate(async ({ dialog }, path) => {
    dialog.showOpenDialog = (async () => ({
      canceled: false,
      filePaths: [path]
    })) as typeof dialog.showOpenDialog
  }, directory)
}

async function mockOpenDialog(app: ElectronApplication, filePath: string): Promise<void> {
  await app.evaluate(async ({ dialog }, path) => {
    dialog.showOpenDialog = (async () => ({
      canceled: false,
      filePaths: [path]
    })) as typeof dialog.showOpenDialog
  }, filePath)
}

async function exportOnce(appWindow: Page): Promise<void> {
  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden({ timeout: 15_000 })
}

/** 只用 Tab 巡覽直到目標獲得焦點；超過上限就失敗，避免無限迴圈。 */
async function pressTabUntilFocused(
  appWindow: Page,
  target: Locator,
  maxTabs = 120
): Promise<void> {
  for (let attempt = 0; attempt < maxTabs; attempt += 1) {
    const focused = await target.evaluate((element) => element === document.activeElement)
    if (focused) {
      return
    }
    await appWindow.keyboard.press('Tab')
  }
  throw new Error(`目標在 ${maxTabs} 次 Tab 後仍未取得焦點`)
}

async function readAverageColor(
  app: ElectronApplication,
  filePath: string
): Promise<{ r: number; g: number; b: number; a: number }> {
  return app.evaluate(({ nativeImage }, path) => {
    const image = nativeImage.createFromPath(path)
    const { width, height } = image.getSize()
    const bitmap = image.toBitmap()
    const region = 20
    const startX = Math.floor(width / 2) - region / 2
    const startY = Math.floor(height / 2) - region / 2
    let r = 0
    let g = 0
    let b = 0
    let a = 0
    let count = 0
    for (let y = startY; y < startY + region; y += 1) {
      for (let x = startX; x < startX + region; x += 1) {
        const index = (y * width + x) * 4
        b += bitmap[index] ?? 0
        g += bitmap[index + 1] ?? 0
        r += bitmap[index + 2] ?? 0
        a += bitmap[index + 3] ?? 0
        count += 1
      }
    }
    return { r: r / count, g: g / count, b: b / count, a: a / count }
  }, filePath)
}

async function readPixelColor(
  app: ElectronApplication,
  filePath: string,
  x: number,
  y: number
): Promise<{ r: number; g: number; b: number; a: number }> {
  return app.evaluate(({ nativeImage }, { path, x, y }) => {
    const image = nativeImage.createFromPath(path)
    const { width } = image.getSize()
    const bitmap = image.toBitmap()
    const index = (y * width + x) * 4
    return {
      b: bitmap[index] ?? 0,
      g: bitmap[index + 1] ?? 0,
      r: bitmap[index + 2] ?? 0,
      a: bitmap[index + 3] ?? 0
    }
  }, { path: filePath, x, y })
}

async function createRedeyeFixture(appWindow: Page): Promise<Buffer> {
  const dataUrl = await appWindow.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 200
    canvas.height = 200
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('無法建立測試畫布')
    }
    context.fillStyle = 'rgb(210, 160, 130)'
    context.fillRect(0, 0, 200, 200)
    context.fillStyle = 'rgb(200, 30, 30)'
    context.fillRect(88, 88, 24, 24)
    return canvas.toDataURL('image/png')
  })
  return Buffer.from(dataUrl.split(',')[1] ?? '', 'base64')
}

// 需先執行 `npm run build`（Playwright 啟動 out/main/index.js）
test('launches the desktop shell and completes the IPC handshake', async () => {
  const { app, appWindow } = await launchApp()

  await expect(appWindow.getByRole('heading', { name: '拍一張好看的大頭貼' })).toBeVisible()
  await expect(appWindow.getByText('IPC 連線正常')).toBeVisible()

  await app.close()
})

test('imports a HEIC photo through the file picker', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/example.heic')

  await expect(appWindow.getByText('example.heic').first()).toBeVisible({ timeout: 20_000 })
  await expect(appWindow.getByText(/image\/png/)).toBeVisible({ timeout: 20_000 })

  await app.close()
})

test('applies EXIF orientation when importing JPEG', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/landscape-6.jpg')

  // 原始檔為 1200×1800（orientation 6），轉正後應為 1800×1200
  await expect(appWindow.getByText(/1800 × 1200/)).toBeVisible()

  await app.close()
})

test('captures a photo from the fake camera', async () => {
  const { app, appWindow } = await launchApp([
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required'
  ])

  await appWindow.getByRole('button', { name: /使用相機拍攝/ }).click()
  await expect(appWindow.getByRole('heading', { name: '相機拍攝' })).toBeVisible()

  await appWindow.waitForFunction(() => {
    const video = document.querySelector('video')
    return video instanceof HTMLVideoElement && video.videoWidth > 0
  })

  const shutter = appWindow.getByRole('button', { name: '拍照' })
  await expect(shutter).toBeEnabled()
  await shutter.click()

  // 回歸：重拍後相機預覽必須恢復（video 不可被卸載）
  await appWindow.getByRole('button', { name: '重拍' }).click()
  await appWindow.waitForFunction(() => {
    const video = document.querySelector('video')
    return video instanceof HTMLVideoElement && video.videoWidth > 0
  })
  await appWindow.getByRole('button', { name: '拍照' }).click()

  await appWindow.getByRole('button', { name: '使用這張' }).click()
  await expect(appWindow.getByText(/camera-\d+\.png/).first()).toBeVisible()

  await app.close()
})

test('captures a burst and lets the user pick a shot', async () => {
  const { app, appWindow } = await launchApp([
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required'
  ])

  await appWindow.getByRole('button', { name: /使用相機拍攝/ }).click()
  await appWindow.waitForFunction(() => {
    const video = document.querySelector('video')
    return video instanceof HTMLVideoElement && video.videoWidth > 0
  })

  await appWindow.getByRole('button', { name: '連拍：關' }).click()
  await expect(appWindow.getByRole('button', { name: '連拍：開' })).toBeVisible()
  await appWindow.getByRole('button', { name: '拍照' }).click()

  for (const n of [1, 2, 3]) {
    await expect(appWindow.getByRole('button', { name: `第 ${n} 張` })).toBeVisible()
  }

  const secondShot = appWindow.getByRole('button', { name: '第 2 張' })
  await secondShot.click()
  await expect(secondShot).toHaveAttribute('aria-pressed', 'true')
  await appWindow.getByRole('button', { name: '使用這張' }).click()
  await expect(appWindow.getByText(/camera-\d+\.png/).first()).toBeVisible()

  await app.close()
})

test('exports an 800×800 PNG through the native save dialog', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/landscape-6.jpg')
  await expect(appWindow.getByText(/1800 × 1200/)).toBeVisible()

  const savePath = outputPath(`joysnap-e2e-${Date.now()}.png`)
  await mockSaveDialog(app, savePath)

  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await expect(appWindow.getByRole('dialog')).toBeVisible()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()

  const data = readFileSync(savePath)
  expect(data.subarray(1, 4).toString()).toBe('PNG')
  expect(data.readUInt32BE(16)).toBe(800)
  expect(data.readUInt32BE(20)).toBe(800)

  // 圓形輸出：角落應透明、中心應不透明
  const circularPath = outputPath(`joysnap-e2e-circular-${Date.now()}.png`)
  await mockSaveDialog(app, circularPath)

  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByLabel('圓形輸出（透明 PNG）').check()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()

  const alpha = await app.evaluate(({ nativeImage }, filePath) => {
    const image = nativeImage.createFromPath(filePath)
    const { width, height } = image.getSize()
    const bitmap = image.toBitmap()
    const alphaAt = (x: number, y: number): number => bitmap[(y * width + x) * 4 + 3] ?? -1
    return {
      width,
      height,
      corner: alphaAt(0, 0),
      center: alphaAt(Math.floor(width / 2), Math.floor(height / 2))
    }
  }, circularPath)

  expect(alpha.width).toBe(800)
  expect(alpha.height).toBe(800)
  expect(alpha.corner).toBe(0)
  expect(alpha.center).toBeGreaterThan(0)

  // JPEG 匯出（含品質設定）
  const jpegPath = outputPath(`joysnap-e2e-${Date.now()}.jpg`)
  await mockSaveDialog(app, jpegPath)

  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByLabel('圓形輸出（透明 PNG）').uncheck()
  await appWindow.getByRole('tab', { name: 'JPEG' }).click()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()

  const jpeg = readFileSync(jpegPath)
  expect(jpeg[0]).toBe(0xff)
  expect(jpeg[1]).toBe(0xd8)
  expect(jpeg.readUInt16BE(2)).toBe(0xffe0)

  await app.close()
})

test('removes the background and exports transparent and solid variants', async () => {
  test.setTimeout(240_000)
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await appWindow.getByRole('tab', { name: '去背' }).click()
  await appWindow.getByRole('button', { name: '一鍵去背' }).click()

  // 首次執行需下載並快取模型
  await expect(appWindow.getByText(/遮罩 \d+ × \d+/)).toBeVisible({ timeout: 180_000 })

  // AC-5：模型已快取後，單次去背須 ≤ 15 秒（不含匯出）
  const started = Date.now()
  await appWindow.getByRole('button', { name: '重新去背' }).click()
  await expect(appWindow.getByRole('button', { name: '取消' })).toBeVisible()
  await expect(appWindow.getByRole('button', { name: '重新去背' })).toBeVisible({ timeout: 20_000 })
  const cutoutMs = Date.now() - started
  expect(cutoutMs).toBeLessThanOrEqual(15_000)

  const readAlpha = async (filePath: string) =>
    app.evaluate(({ nativeImage }, path) => {
      const image = nativeImage.createFromPath(path)
      const { width, height } = image.getSize()
      const bitmap = image.toBitmap()
      const alphaAt = (x: number, y: number): number => bitmap[(y * width + x) * 4 + 3] ?? -1
      return {
        width,
        height,
        corner: alphaAt(0, 0),
        center: alphaAt(Math.floor(width / 2), Math.floor(height / 2))
      }
    }, filePath)

  const transparentPath = outputPath(`joysnap-cutout-${Date.now()}.png`)
  await mockSaveDialog(app, transparentPath)
  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()

  const transparent = await readAlpha(transparentPath)
  expect(transparent.corner).toBe(0)
  expect(transparent.center).toBeGreaterThan(0)

  const solidPath = outputPath(`joysnap-solid-${Date.now()}.png`)
  await mockSaveDialog(app, solidPath)
  await appWindow.getByRole('button', { name: '純色' }).click()
  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()

  const solid = await readAlpha(solidPath)
  expect(solid.corner).toBe(255)
  expect(solid.center).toBe(255)

  // 筆刷：移除中心 → 匯出應透明；Undo 後應還原
  await appWindow.getByRole('button', { name: '透明' }).click()
  await appWindow.getByRole('button', { name: '移除' }).click()

  const overlay = appWindow.locator('.cursor-crosshair')
  const box = await overlay.boundingBox()
  if (!box) {
    throw new Error('找不到筆刷畫布')
  }
  const centerX = box.x + box.width / 2
  const centerY = box.y + box.height / 2
  await appWindow.mouse.move(centerX, centerY)
  await appWindow.mouse.down()
  await appWindow.mouse.move(centerX + 20, centerY, { steps: 4 })
  await appWindow.mouse.up()

  const erasedPath = outputPath(`joysnap-erased-${Date.now()}.png`)
  await mockSaveDialog(app, erasedPath)
  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()
  expect((await readAlpha(erasedPath)).center).toBe(0)

  await appWindow.getByRole('button', { name: '復原' }).click()

  const restoredPath = outputPath(`joysnap-restored-${Date.now()}.png`)
  await mockSaveDialog(app, restoredPath)
  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()
  expect((await readAlpha(restoredPath)).center).toBeGreaterThan(0)

  await app.close()
})

test('applies a procedural gallery background and exports it', async () => {
  test.setTimeout(240_000)
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await appWindow.getByRole('tab', { name: '去背' }).click()
  await appWindow.getByRole('button', { name: '一鍵去背' }).click()

  // 首次執行需下載並快取模型
  await expect(appWindow.getByText(/遮罩 \d+ × \d+/)).toBeVisible({ timeout: 180_000 })

  await appWindow.getByRole('button', { name: '圖庫' }).click()
  const aurora = appWindow.getByRole('button', { name: '極光' })
  await expect(aurora).toBeVisible()
  await aurora.click()
  await expect(aurora).toHaveAttribute('aria-pressed', 'true')

  const galleryPath = outputPath(`joysnap-gallery-${Date.now()}.png`)
  await mockSaveDialog(app, galleryPath)
  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByRole('button', { name: '儲存檔案' }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden()

  const alpha = await app.evaluate(({ nativeImage }, filePath) => {
    const image = nativeImage.createFromPath(filePath)
    const { width, height } = image.getSize()
    const bitmap = image.toBitmap()
    const alphaAt = (x: number, y: number): number => bitmap[(y * width + x) * 4 + 3] ?? -1
    return {
      width,
      height,
      corner: alphaAt(0, 0),
      center: alphaAt(Math.floor(width / 2), Math.floor(height / 2))
    }
  }, galleryPath)

  expect(alpha.width).toBe(800)
  expect(alpha.height).toBe(800)
  expect(alpha.corner).toBe(255)
  expect(alpha.center).toBe(255)

  await app.close()
})

test('batch exports multiple preset sizes into a folder', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  const directory = outputPath(`joysnap-batch-${Date.now()}`)
  mkdirSync(directory, { recursive: true })
  await mockOpenDirectoryDialog(app, directory)

  await appWindow.getByRole('button', { name: /匯出/ }).click()
  await appWindow.getByRole('button', { name: '批次匯出', exact: true }).click()
  await expect(appWindow.getByRole('dialog')).toBeHidden({ timeout: 30_000 })

  const files = readdirSync(directory).sort()
  expect(files).toHaveLength(2)
  expect(files.some((file) => file.endsWith('-social.png'))).toBe(true)
  expect(files.some((file) => file.endsWith('-resume.png'))).toBe(true)
  for (const file of files) {
    const data = readFileSync(join(directory, file))
    expect(data.subarray(1, 4).toString()).toBe('PNG')
  }

  await app.close()
})

test('opens recent files from the application menu', async () => {
  const { app, appWindow } = await launchApp()

  const clickMenuItem = async (id: string): Promise<void> => {
    await app.evaluate(({ Menu }, itemId) => {
      Menu.getApplicationMenu()?.getMenuItemById(itemId)?.click()
    }, id)
  }

  await clickMenuItem('recent-clear')

  await mockOpenDialog(app, join(process.cwd(), 'e2e/fixtures/portrait.jpg'))
  await appWindow.getByRole('button', { name: /^匯入照片/ }).click()
  await expect(appWindow.getByText('portrait.jpg').first()).toBeVisible()

  await mockOpenDialog(app, join(process.cwd(), 'e2e/fixtures/landscape-6.jpg'))
  await appWindow.getByRole('button', { name: '匯入', exact: true }).click()
  await expect(appWindow.getByText(/1800 × 1200/)).toBeVisible()

  // recent-0 = landscape-6.jpg，recent-1 = portrait.jpg
  await clickMenuItem('recent-1')
  await expect(appWindow.getByText('portrait.jpg').first()).toBeVisible()

  await clickMenuItem('recent-clear')
  await app.close()
})

test('applies filter presets and reset on export', async () => {
  test.setTimeout(60_000)
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  await appWindow.getByRole('tab', { name: '調整' }).click()
  await appWindow.getByRole('button', { name: '黑白' }).click()

  const monoPath = outputPath(`joysnap-mono-${Date.now()}.png`)
  await mockSaveDialog(app, monoPath)
  await exportOnce(appWindow)

  const mono = await readAverageColor(app, monoPath)
  expect(Math.abs(mono.r - mono.g)).toBeLessThan(0.5)
  expect(Math.abs(mono.g - mono.b)).toBeLessThan(0.5)

  await appWindow.getByRole('button', { name: '漫畫' }).click()
  const comicPath = outputPath(`joysnap-comic-${Date.now()}.png`)
  await mockSaveDialog(app, comicPath)
  await exportOnce(appWindow)

  const comic = await readAverageColor(app, comicPath)
  const comicDifference =
    Math.abs(comic.r - mono.r) + Math.abs(comic.g - mono.g) + Math.abs(comic.b - mono.b)
  expect(comicDifference).toBeGreaterThan(1)

  await appWindow.getByRole('button', { name: '線稿' }).click()
  const sketchPath = outputPath(`joysnap-sketch-${Date.now()}.png`)
  await mockSaveDialog(app, sketchPath)
  await exportOnce(appWindow)

  const sketch = await readAverageColor(app, sketchPath)
  expect(Math.abs(sketch.r - sketch.g)).toBeLessThan(0.5)
  expect(Math.abs(sketch.g - sketch.b)).toBeLessThan(0.5)

  await appWindow.getByRole('button', { name: '網點' }).click()
  const halftonePath = outputPath(`joysnap-halftone-${Date.now()}.png`)
  await mockSaveDialog(app, halftonePath)
  await exportOnce(appWindow)

  const halftoneColor = await readAverageColor(app, halftonePath)
  expect(Math.abs(halftoneColor.r - halftoneColor.g)).toBeLessThan(0.5)
  expect(Math.abs(halftoneColor.g - halftoneColor.b)).toBeLessThan(0.5)

  await appWindow.getByRole('button', { name: '復古' }).click()
  const vintagePath = outputPath(`joysnap-vintage-${Date.now()}.png`)
  await mockSaveDialog(app, vintagePath)
  await exportOnce(appWindow)

  const vintageColor = await readAverageColor(app, vintagePath)
  expect(vintageColor.r).toBeGreaterThan(vintageColor.b)

  await appWindow.getByRole('button', { name: '重設全部' }).click()

  const resetPath = outputPath(`joysnap-reset-${Date.now()}.png`)
  await mockSaveDialog(app, resetPath)
  await exportOnce(appWindow)

  const reset = await readAverageColor(app, resetPath)
  const difference =
    Math.abs(mono.r - reset.r) + Math.abs(mono.g - reset.g) + Math.abs(mono.b - reset.b)
  expect(difference).toBeGreaterThan(3)

  await app.close()
})

async function injectAxe(appWindow: Page): Promise<void> {
  // 以 CDP init script 注入（不受頁面 CSP 限制），再重新載入
  await appWindow.addInitScript({ content: axe.source })
  await appWindow.reload()
}

async function analyzeAccessibility(
  appWindow: Page
): Promise<{ id: string; impact: string | null; targets: string[][] }[]> {
  return appWindow.evaluate(async () => {
    const axeGlobal = (
      window as unknown as {
        axe: {
          run: (context: Document) => Promise<{
            violations: Array<{
              id: string
              impact: string | null
              nodes: Array<{ target: string[]; html: string }>
            }>
          }>
        }
      }
    ).axe
    const results = await axeGlobal.run(document)
    return results.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      targets: nodes.map((node) => node.target)
    }))
  })
}

async function clearDraftStore(appWindow: Page): Promise<void> {
  await appWindow.evaluate(async () => {
    localStorage.removeItem('joysnap-active-draft')
    await new Promise<void>((resolve) => {
      const request = indexedDB.open('joysnap', 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore('drafts')
      }
      request.onsuccess = () => {
        const database = request.result
        const transaction = database.transaction('drafts', 'readwrite')
        transaction.objectStore('drafts').clear()
        transaction.oncomplete = () => {
          database.close()
          resolve()
        }
        transaction.onerror = () => {
          database.close()
          resolve()
        }
      }
      request.onerror = () => resolve()
    })
  })
}

test('autosaves a draft and restores it after relaunch', async () => {
  test.setTimeout(60_000)
  const first = await launchApp()
  await clearDraftStore(first.appWindow)
  await first.appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(first.appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()
  await first.appWindow.waitForTimeout(2500)
  await first.app.close()

  const second = await launchApp()
  await expect(second.appWindow.getByText('已自動儲存上次的編輯')).toBeVisible({
    timeout: 10_000
  })
  await second.appWindow.getByRole('button', { name: '繼續編輯' }).click()
  await expect(second.appWindow.getByText('portrait.jpg').first()).toBeVisible()
  await clearDraftStore(second.appWindow)
  await second.app.close()
})

test('keeps multiple drafts and reopens one from the list', async () => {
  test.setTimeout(60_000)
  const { app, appWindow } = await launchApp()
  await clearDraftStore(appWindow)

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()
  await appWindow.waitForTimeout(2500)
  await appWindow.getByRole('button', { name: '返回首頁' }).click()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/landscape-6.jpg')
  await expect(appWindow.getByText(/1800 × 1200/)).toBeVisible()
  await appWindow.waitForTimeout(2500)
  await appWindow.getByRole('button', { name: '返回首頁' }).click()

  await expect(appWindow.getByRole('button', { name: '開啟草稿 portrait.jpg' })).toBeVisible()
  await expect(appWindow.getByRole('button', { name: '開啟草稿 landscape-6.jpg' })).toBeVisible()

  await appWindow.getByRole('button', { name: '開啟草稿 portrait.jpg' }).click()
  await expect(appWindow.getByText('portrait.jpg').first()).toBeVisible()

  await clearDraftStore(appWindow)
  await app.close()
})

test('has no critical accessibility violations', async () => {
  const { app, appWindow } = await launchApp()
  await injectAxe(appWindow)

  const home = await analyzeAccessibility(appWindow)
  expect(
    home.filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
  ).toEqual([])

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  const editor = await analyzeAccessibility(appWindow)
  expect(
    editor.filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
  ).toEqual([])

  // 滑桿可用鍵盤操作
  const zoom = appWindow.getByRole('slider', { name: '縮放' })
  await zoom.focus()
  const before = await zoom.getAttribute('aria-valuenow')
  await zoom.press('ArrowRight')
  expect(await zoom.getAttribute('aria-valuenow')).not.toBe(before)

  await app.close()
})

test('switches interface languages', async () => {
  const { app, appWindow } = await launchApp()
  const languageSelect = appWindow.getByRole('combobox')

  await languageSelect.selectOption('en')
  await expect(appWindow.getByRole('heading', { name: 'Take a great profile photo' })).toBeVisible()

  await languageSelect.selectOption('ja')
  await expect(
    appWindow.getByRole('heading', { name: '素敵なプロフィール写真を撮ろう' })
  ).toBeVisible()

  await languageSelect.selectOption('zh-CN')
  await expect(appWindow.getByRole('heading', { name: '拍一张好看的头像' })).toBeVisible()

  await languageSelect.selectOption('zh-TW')
  await expect(appWindow.getByRole('heading', { name: '拍一張好看的大頭貼' })).toBeVisible()

  await app.close()
})

test('activates the keyboard skip link', async () => {
  const { app, appWindow } = await launchApp()

  const skipLink = appWindow.getByRole('link', { name: '跳至主要內容' })
  await skipLink.focus()
  await appWindow.keyboard.press('Enter')
  await expect(appWindow.locator('#main-content')).toBeFocused()

  await app.close()
})

test('completes import → crop → cutout → export using only the keyboard', async () => {
  test.setTimeout(180_000)
  const { app, appWindow } = await launchApp()

  // 匯入：原生開啟對話框以 mock 提供檔案，按鈕只用 Tab + Enter 啟動
  await mockOpenDialog(app, join(process.cwd(), 'e2e/fixtures/portrait.jpg'))
  const importButton = appWindow.getByRole('button', { name: /^匯入照片/ })
  await pressTabUntilFocused(appWindow, importButton)
  await appWindow.keyboard.press('Enter')

  const exportButton = appWindow.getByRole('button', { name: /匯出/ })
  await expect(exportButton).toBeEnabled({ timeout: 15_000 })

  // 裁切：只用 Tab 走到縮放滑桿，方向鍵改值
  const zoom = appWindow.getByRole('slider', { name: '縮放' })
  await pressTabUntilFocused(appWindow, zoom)
  const before = await zoom.getAttribute('aria-valuenow')
  await appWindow.keyboard.press('ArrowRight')
  await expect(zoom).not.toHaveAttribute('aria-valuenow', before ?? '')

  // 去背：Tab 回分頁列，方向鍵切到「去背」，再 Tab 到一鍵去背並 Enter
  const cropTab = appWindow.getByRole('tab', { name: '裁切' })
  await pressTabUntilFocused(appWindow, cropTab)
  await appWindow.keyboard.press('ArrowRight')
  const cutoutButton = appWindow.getByRole('button', { name: '一鍵去背' })
  await pressTabUntilFocused(appWindow, cutoutButton)
  await appWindow.keyboard.press('Enter')
  await expect(appWindow.getByRole('button', { name: '重新去背' })).toBeVisible({
    timeout: 120_000
  })

  // 匯出：Ctrl+E 開對話框，Tab 到儲存檔案後 Enter
  const savePath = outputPath(`joysnap-keyboard-${Date.now()}.png`)
  await mockSaveDialog(app, savePath)
  await appWindow.keyboard.press('Control+e')
  await expect(appWindow.getByRole('dialog')).toBeVisible()

  const saveButton = appWindow.getByRole('button', { name: '儲存檔案' })
  await pressTabUntilFocused(appWindow, saveButton)
  await appWindow.keyboard.press('Enter')
  await expect(appWindow.getByRole('dialog')).toBeHidden({ timeout: 15_000 })

  const data = readFileSync(savePath)
  expect(data.subarray(1, 4).toString()).toBe('PNG')
  expect(data.readUInt32BE(16)).toBe(800)
  expect(data.readUInt32BE(20)).toBe(800)

  await app.close()
})

test('shows a local face composition guide without affecting export', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  await appWindow.getByRole('checkbox', { name: '臉部構圖提示' }).check()
  const status = appWindow.getByRole('status', { name: '臉部構圖提示' })
  await expect(status).toBeVisible()
  await expect(status).toHaveText(/構圖良好|臉部偏|未偵測到臉部/)

  // 提示為預覽 overlay，不改變匯出結果
  const savePath = outputPath(`joysnap-composition-${Date.now()}.png`)
  await mockSaveDialog(app, savePath)
  await exportOnce(appWindow)
  const data = readFileSync(savePath)
  expect(data.subarray(1, 4).toString()).toBe('PNG')
  expect(data.readUInt32BE(16)).toBe(800)

  await app.close()
})

test('applies a PureSignal preset and exports', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await appWindow.getByRole('tab', { name: '純化' }).click()
  await appWindow.getByRole('button', { name: '中度' }).click()

  await appWindow.getByRole('combobox', { name: 'ISO 噪聲設定檔' }).selectOption('3200')
  await expect(appWindow.getByRole('slider', { name: '雜色減少（亮度）' })).toHaveAttribute(
    'aria-valuenow',
    '45'
  )
  await expect(appWindow.getByRole('slider', { name: '雜色減少（色彩）' })).toHaveAttribute(
    'aria-valuenow',
    '60'
  )

  const savePath = outputPath(`joysnap-puresignal-${Date.now()}.png`)
  await mockSaveDialog(app, savePath)
  await exportOnce(appWindow)

  expect(existsSync(savePath)).toBe(true)
  await app.close()
})

test('imports a Sony ARW file', async () => {
  test.setTimeout(180_000)
  const fixture = process.env.JOYSNAP_ARW_FIXTURE
  test.skip(!fixture, 'set JOYSNAP_ARW_FIXTURE to a RAW file')
  const { app, appWindow } = await launchApp()
  appWindow.on('console', (message) => console.log('console:', message.type(), message.text()))

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles(fixture!)
  await expect(appWindow.getByText(/×/).first()).toBeVisible({ timeout: 120_000 })
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  // RAW 域降噪（LibRaw FBDD）
  await appWindow.getByRole('tab', { name: '純化' }).click()
  await expect(appWindow.getByText('RAW 解碼降噪')).toBeVisible()
  await appWindow.getByRole('button', { name: '強', exact: true }).click()
  await appWindow.getByRole('button', { name: '重新解碼' }).click()
  await expect(appWindow.getByText('已完成 RAW 降噪').first()).toBeVisible({
    timeout: 150_000
  })

  await app.close()
})

test('moves a radial local mask by dragging on the canvas', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await appWindow.getByRole('tab', { name: '遮罩' }).click()
  await appWindow.getByRole('button', { name: '徑向漸層' }).click()

  const centerX = appWindow.getByRole('slider', { name: '中心 X' })
  const before = await centerX.getAttribute('aria-valuenow')

  const stage = appWindow.locator('.konvajs-content').first()
  const box = await stage.boundingBox()
  if (!box) {
    throw new Error('找不到畫布')
  }
  await appWindow.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await appWindow.mouse.down()
  await appWindow.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, {
    steps: 5
  })
  await appWindow.mouse.up()

  await expect(centerX).not.toHaveAttribute('aria-valuenow', before ?? '')
  await app.close()
})

test('paints a local brush mask and undoes it', async () => {
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await appWindow.getByRole('tab', { name: '遮罩' }).click()
  await appWindow.getByRole('button', { name: '筆刷' }).click()

  const coverage = appWindow.getByText(/已塗抹 \d+\.\d+%/)
  await expect(coverage).toHaveText('已塗抹 0.0%')

  const stage = appWindow.locator('.konvajs-content').first()
  const box = await stage.boundingBox()
  if (!box) {
    throw new Error('找不到畫布')
  }
  await appWindow.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await appWindow.mouse.down()
  await appWindow.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 20, {
    steps: 5
  })
  await appWindow.mouse.up()

  await expect(coverage).not.toHaveText('已塗抹 0.0%')

  await appWindow.getByRole('button', { name: '復原' }).click()
  await expect(coverage).toHaveText('已塗抹 0.0%')

  await app.close()
})

test('removes red-eye and restores it with the mask eraser', async () => {
  test.setTimeout(60_000)
  const { app, appWindow } = await launchApp()

  const fixture = await createRedeyeFixture(appWindow)
  await appWindow.getByLabel('從檔案匯入照片').setInputFiles({
    name: 'redeye.png',
    mimeType: 'image/png',
    buffer: fixture
  })
  await expect(appWindow.getByText('redeye.png').first()).toBeVisible()
  await expect(appWindow.getByText(/200 × 200/)).toBeVisible()

  await appWindow.getByRole('tab', { name: '遮罩' }).click()
  await appWindow.getByRole('button', { name: '紅眼去除', exact: true }).click()
  await expect(appWindow.getByRole('slider', { name: '紅眼去除強度' })).toHaveAttribute(
    'aria-valuenow',
    '100'
  )

  const overlay = appWindow.locator('.cursor-crosshair')
  const box = await overlay.boundingBox()
  if (!box) {
    throw new Error('找不到紅眼遮罩畫布')
  }
  const centerX = box.x + box.width / 2
  const centerY = box.y + box.height / 2

  await appWindow.mouse.move(centerX, centerY)
  await appWindow.mouse.down()
  await appWindow.mouse.up()

  // 匯出預設 800×800：來源 200×200 放大 4×，中央紅眼中心為 (400, 400)
  const removedPath = outputPath(`joysnap-redeye-removed-${Date.now()}.png`)
  await mockSaveDialog(app, removedPath)
  await exportOnce(appWindow)

  const removedCenter = await readPixelColor(app, removedPath, 400, 400)
  const removedSkin = await readPixelColor(app, removedPath, 80, 80)
  expect(removedCenter.r).toBeLessThan(100)
  expect(removedCenter.g).toBeLessThan(100)
  expect(removedCenter.b).toBeLessThan(100)
  expect(Math.abs(removedSkin.r - 210)).toBeLessThanOrEqual(5)
  expect(Math.abs(removedSkin.g - 160)).toBeLessThanOrEqual(5)
  expect(Math.abs(removedSkin.b - 130)).toBeLessThanOrEqual(5)

  // 擦除後重塗同一點，中央應還原為紅色像素
  await appWindow.getByRole('button', { name: '擦除', exact: true }).click()
  await appWindow.mouse.move(centerX, centerY)
  await appWindow.mouse.down()
  await appWindow.mouse.up()

  const restoredPath = outputPath(`joysnap-redeye-restored-${Date.now()}.png`)
  await mockSaveDialog(app, restoredPath)
  await exportOnce(appWindow)

  const restoredCenter = await readPixelColor(app, restoredPath, 400, 400)
  expect(restoredCenter.r).toBeGreaterThan(180)
  expect(restoredCenter.r).toBeGreaterThan(removedCenter.r + 80)

  await app.close()
})

test('applies auto white balance and reverts with undo', async () => {
  test.setTimeout(60_000)
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  await appWindow.getByRole('tab', { name: '調整' }).click()

  const temperature = appWindow.getByRole('slider', { name: '色溫' })
  const tint = appWindow.getByRole('slider', { name: '品紅↔綠' })

  const tempBefore = await temperature.getAttribute('aria-valuenow')
  const tintBefore = await tint.getAttribute('aria-valuenow')

  await appWindow.getByRole('button', { name: '自動白平衡' }).click()

  // 自動白平衡應該至少改變其中一個白平衡軸
  const tempAfter = await temperature.getAttribute('aria-valuenow')
  const tintAfter = await tint.getAttribute('aria-valuenow')
  expect(tempAfter !== tempBefore || tintAfter !== tintBefore).toBe(true)

  await appWindow.getByRole('button', { name: '復原' }).click()

  await expect(temperature).toHaveAttribute('aria-valuenow', tempBefore!)
  await expect(tint).toHaveAttribute('aria-valuenow', tintBefore!)

  await app.close()
})

test('shows error on cutout failure and succeeds on retry', async () => {
  test.setTimeout(60_000)
  const { app, appWindow } = await launchApp()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  // 攔截 Worker：第一次回傳失敗訊息，第二次回傳有效 4×4 PNG 遮罩以驗證重試流程
  await appWindow.evaluate(() => {
    let attempt = 0
    const OriginalWorker = window.Worker
    class MockCutoutWorker extends EventTarget {
      terminate(): void {}
      postMessage(data: { type?: string; requestId?: string }): void {
        if (data?.type !== 'run' || !data.requestId) return
        attempt += 1
        const requestId = data.requestId
        if (attempt === 1) {
          setTimeout(() => {
            this.dispatchEvent(
              new MessageEvent('message', {
                data: { type: 'error', requestId, message: 'Mock segmentation failure' }
              })
            )
          }, 20)
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = 4
        canvas.height = 4
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, 4, 4)
        }
        canvas.toBlob((blob) => {
          this.dispatchEvent(
            new MessageEvent('message', {
              data: { type: 'progress', requestId, progress: 0.5, label: 'segmenting' }
            })
          )
          this.dispatchEvent(
            new MessageEvent('message', {
              data: { type: 'done', requestId, cutout: blob }
            })
          )
        }, 'image/png')
      }
    }
    window.Worker = function (url: string | URL, options?: WorkerOptions) {
      if (String(url).includes('segmentation')) {
        return new MockCutoutWorker() as unknown as Worker
      }
      return new OriginalWorker(url, options)
    } as unknown as typeof Worker
  })

  await appWindow.getByRole('tab', { name: '去背' }).click()
  await appWindow.getByRole('button', { name: '一鍵去背' }).click()

  await expect(appWindow.getByText('去背失敗，請再試一次。')).toBeVisible()
  await expect(appWindow.getByRole('button', { name: '一鍵去背' })).toBeEnabled()

  // 重試後應恢復正常並顯示遮罩尺寸
  await appWindow.getByRole('button', { name: '一鍵去背' }).click()
  await expect(appWindow.getByText('遮罩 4 × 4')).toBeVisible()
  await expect(appWindow.getByText('去背失敗，請再試一次。')).toBeHidden()

  await app.close()
})

test('meets AC-6 cold launch paint and load performance budgets', async () => {
  test.setTimeout(60_000)
  const { app, appWindow } = await launchApp()
  await expect(appWindow.getByLabel('從檔案匯入照片')).toBeVisible()

  const metrics = await appWindow.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    const fcp = performance
      .getEntriesByType('paint')
      .find((entry) => entry.name === 'first-contentful-paint')
    return {
      domContentLoadedMs: nav?.domContentLoadedEventEnd ?? 0,
      loadMs: nav?.loadEventEnd ?? 0,
      fcpMs: fcp?.startTime ?? 0
    }
  })

  expect(metrics.domContentLoadedMs).toBeGreaterThan(0)
  expect(metrics.domContentLoadedMs).toBeLessThanOrEqual(2_000)
  expect(metrics.loadMs).toBeLessThanOrEqual(3_000)
  expect(metrics.fcpMs).toBeLessThanOrEqual(2_000)

  await app.close()
})
