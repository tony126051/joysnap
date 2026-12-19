import { existsSync } from 'node:fs'
import { _electron as electron, expect, test } from '@playwright/test'

test.skip(
  !process.env.JOYSNAP_PACKAGED_E2E || !existsSync('release/linux-unpacked/joysnap'),
  '打包版測試需先執行 npm run dist:linux，並設定 JOYSNAP_PACKAGED_E2E=1'
)

test('packaged app: launch, HEIC import and cutout', async () => {
  test.setTimeout(300_000)
  const app = await electron.launch({
    executablePath: 'release/linux-unpacked/joysnap',
    args: []
  })
  const appWindow = await app.firstWindow()
  appWindow.on('console', (message) => console.log('console:', message.type(), message.text()))
  appWindow.on('pageerror', (error) => console.log('pageerror:', error))

  await expect(appWindow.getByRole('heading', { name: '拍一張好看的大頭貼' })).toBeVisible()

  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/example.heic')
  await expect(appWindow.getByText('example.heic').first()).toBeVisible()
  await expect(appWindow.getByText(/image\/png/)).toBeVisible()

  await appWindow.getByRole('button', { name: '返回首頁' }).click()
  await appWindow.getByLabel('從檔案匯入照片').setInputFiles('e2e/fixtures/portrait.jpg')
  await expect(appWindow.getByRole('button', { name: /匯出/ })).toBeEnabled()

  await appWindow.getByRole('tab', { name: '去背' }).click()
  await appWindow.getByRole('button', { name: '一鍵去背' }).click()
  await expect(appWindow.getByText(/遮罩 \d+ × \d+/)).toBeVisible({ timeout: 240_000 })

  await app.close()
})
