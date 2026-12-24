# T12：程式碼簽章與自動更新 — 落地計畫與 Human gate

狀態：🔴 **blocked：需憑證與更新伺服器（Human gate）**
對應：roadmap M6「程式碼簽章」「自動更新」、spec §11 隱私與安全、harness `roles.md#human`

本文是**準備與決策輸入**，不是已完成的實作。簽章、推送 tag、發布 Release 與部署更新伺服器都是不可逆操作，依 microharness／nanoharness 規則必須由 Human 拍板執行。

## 1. 現況盤點

| 項目 | 現況 | 檔案 |
|---|---|---|
| 三平台打包 | ✅ Ubuntu／Windows／macOS runner 皆成功（AppImage+deb／NSIS／DMG），但未上架 | `.github/workflows/release.yml`、`electron-builder.yml` |
| Windows 簽章 | ❌ `win` 區塊無 `cscLink`／`signAndEditExecutable` | `electron-builder.yml:29-37` |
| macOS 簽章與公證 | ❌ `mac` 區塊無 `identity`／notarize | `electron-builder.yml:39-43` |
| 自動更新 | ❌ 無 `electron-updater`、無 `app-update.yml`、無 `autoUpdater` IPC | `package.json`、`electron/main/ipc.ts` |
| 更新發布 | ❌ Release workflow 只 `upload-artifact`，不 publish | `.github/workflows/release.yml:38-46` |
| 網路請求 | 目前僅去背模型首次下載（`staticimgly.com`）；**任何更新檢查都是新增網路請求，須先改 spec §11 與 PRIVACY.md** | `spec.md:445-449`、`PRIVACY.md` |

## 2. 需要 Human 提供的資源

1. **Windows 簽章憑證**：EV／OV Authenticode 憑證（`.pfx` 或 Azure Trusted Signing），以及 GitHub Actions secrets `WIN_CSC_LINK`、`WIN_CSC_KEY_PASSWORD`。
2. **macOS 簽章與公證**：Apple Developer ID Application 憑證、App Store Connect App 專用密碼、Team ID；GitHub secrets `MAC_CSC_LINK`、`MAC_CSC_KEY_PASSWORD`、`APPLE_ID`、`APPLE_APP_SPECIFIC_PASSWORD`、`APPLE_TEAM_ID`。
3. **更新來源決策**：
   - 方案 A（較簡單）：GitHub Releases 作 `generic` provider，CI 在 tag 時 publish 並生成 `latest.yml`／`latest-mac.yml`。
   - 方案 B（自管）：自有static host／CDN，需額外部署與網域白名單。
4. **首次发布 tag**：`v1.0.0`（Human 下達，不可逆）。
5. **新依賴核准**：`electron-updater`（目前不在 `package.json`；需求审定後才可加）。

## 3. 實作步驟（Human 核准後執行）

| 步驟 | 內容 | 驗證 |
|---|---|---|
| S1 | `spec.md §11` 與 `PRIVACY.md` 補「更新檢查僅請求更新中繼檔，不上傳影像」；CS_P / CSP `connect-src` 限更新網域 | typecheck／lint／E2E Network 檢查 |
| S2 | 新增 `electron-updater`；`electron-builder.yml` 加 `publish`（human 選 A／B）、Windows/macOS 簽章與公證設定 | `npm run dist:win`、`dist:mac` 在本機或 CI 成功且簽章驗證通過 |
| S3 | `electron/main/ipc.ts`＋preload 白名單加 `checkForUpdates`／`downloadAndInstall`；UI 顯示「檢查更新／下載進度／重新啟動安裝」 | 手動與 E2E（mock updater） |
| S4 | Release workflow 在 `v*` tag 帶入簽章 secrets 並 publish 更新中繼檔 | GitHub Actions 成功、產物可驗證簽章 |
| S5 | Human 推送 `v1.0.0` tag；Windows／macOS 實機驗證安裝、簽章信任與自動更新 | 三平台手動清單（`docs/three-platform-manual-test.md`） |

## 4. 風險與回滾

- **簽章憑證外洩**：只放 GitHub Actions encrypted secrets，不進 repo／log；`electron-builder` 簽章失敗不 publish。
- **macOS 公證失敗**：DMG 可被手動強制開啟，但自動更新會被 Gatekeeper 擋；須先修正再發 tag。
- **更新中繼檔被竄改**：使用 provider 的簽名驗證（GitHub Releases 走 HTTPS＋checksum），不引入自訂下載。
- **local-first 侵犯**：更新檢查必須可關閉、只抓中繼檔與更新包、絕不帶使用者影像或遮罩；未改 spec 前不得上線。
- **回滾**：不撤銷已推送 tag；下一個修復版tag 覆蓋更新中繼檔；簽章設定可從 `release.yml`／`electron-builder.yml` revert。

## 5. 目前可先做／不可先做

- ✅ 可做：本計畫、Human 資源盤點、更新檢查的 spec／PRIVACY 文字草案（待核准）。
- ⛔ 不可做：生成或寫入憑證、改 `release.yml` 自動 publish、加新依賴、推送 tag／簽章／發布。

Human 提供上述資源並核准方案後，才從新的 feature 分支依 S1–S5 執行。
