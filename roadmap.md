# JoySnap — Roadmap 與實作清單

- **版本**: v0.2
- **日期**: 2026-12-17
- **對應規格**: [spec.md](./spec.md)

---

## 使用方式

- 以里程碑 (M0–M6) 依序推進，每個里程碑都有 **驗收條件 (Gate)**，未通過不進入下一階段。
- 任務以 `- [ ]` 勾選；完成後改為 `- [x]`。
- 預估以「單人開發者、已熟悉 TS/React」為基準，僅供參考。
- 標記說明：`[M]` 必要、`[S]` 次要、`[C]` 加分；`⛓` 表示有前置依賴。

---

## 里程碑總覽

| 里程碑 | 主題 | 預估 | 產出 |
|--------|------|------|------|
| M0 | 專案初始化（Electron）與設計基礎 | 1–1.5 天 | 可執行的桌面空殼 + CI |
| M1 | 相機拍攝與影像匯入（含 HEIC） | 2.5–4 天 | 能取得照片 |
| M2 | 裁切、變形、匯出 MVP | 2–3 天 | 第一條完整流程 |
| M3 | 去背與背景更換 | 3–5 天 | 核心賣點 |
| M4 | 修圖、濾鏡、比較模式 | 2–3 天 | 可用成品 |
| M5 | 尺寸範本、UX、無障礙、i18n | 2–3 天 | 可交付品質 |
| M6 | 三平台打包、效能、測試、發布 | 3–5 天 | 安裝檔 + 發布管線 |
| Backlog | 未來功能 | - | 迭代方向 |

**累計預估：約 16–24 個工作日（含緩衝）**

---

## M0 — 專案初始化（Electron）與設計基礎

**目標**：建立可開發、可測試、可打包的跨平台桌面骨架。

**狀態**：✅ 完成（2026-12-17）

- [x] 以 `electron-vite` + React + TypeScript 建立專案（Main / Preload / Renderer）
- [x] `tsconfig` 開啟 `strict`、`noUncheckedIndexedAccess`
- [x] Electron 安全設定：`contextIsolation: true`、`sandbox: true`、`nodeIntegration: false`
- [x] Preload 白名單 API 骨架：`openImageDialog`、`saveImageDialog`、`getVersion`、`ping`、`onMenuAction`
- [x] IPC 型別定義（`src/types/ipc.ts`），Main 與 Renderer 共用
- [x] 系統選單（開啟檔案、另存新檔、結束、編輯／檢視／視窗 role）與單一實例鎖
- [x] 設定 ESLint + Prettier + `eslint-plugin-react-hooks`
- [x] 安裝 Tailwind CSS 與 shadcn/ui 基礎元件（Button、Slider、Dialog、Toast、Tabs）
- [x] 建立目錄結構（`electron/main`、`electron/preload`、`src/app`、`src/features/*`、`src/stores`、`src/lib`、`src/workers`、`src/i18n`、`src/types`）
- [x] 設定 Vitest + Testing Library；建立 smoke test（App 導航、IPC 匯入、`cn`）
- [x] 設定 Playwright（Electron 模式）並通過啟動測試
- [x] GitHub Actions CI：`typecheck → lint → test → build`（ubuntu-latest）
- [x] 基本版面：首頁（來源選擇）、編輯器頁、匯出對話框
- [x] 定義設計 token（顏色、間距、圓角）與暗色模式切換 `[S]`
- [x] 撰寫 README（安裝、開發、建置、E2E 指令）

**Gate M0**
- [x] `npm run dev` 可啟動 Electron 視窗；`npm run build` 成功；CI 等價檢查（typecheck/lint/test/build）綠燈
- [x] 空殼頁面可導航：首頁 → 編輯器 → 匯出
- [x] Preload API 可被 Renderer 呼叫（IPC ping 測試；E2E 驗證「IPC 連線正常」）

---

## M1 — 相機拍攝與影像匯入（含 HEIC）

**目標**：使用者能取得一張照片（拍攝或匯入，含 iPhone HEIC）。

**狀態**：✅ 完成（2026-12-17），三平台實機驗證待補

### 相機

- [x] `useCamera` hook：`getUserMedia`、權限狀態（實作為 `idle / requesting / ready / denied / unavailable / error`）
- [x] 列舉視訊裝置（`enumerateDevices`），以裝置選單切換鏡頭 `[S]`
- [x] 鏡像預覽（預設開）＋ 切換按鈕
- [x] 倒數計時（關 / 3s / 5s），拍攝時以 canvas 擷取
- [x] 拍攝後預覽：「使用這張 / 重拍」
- [x] 安全區橢圓框 + 三分線輔助線
- [x] 元件卸載／離開頁面時釋放 `MediaStream`
- [x] 權限被拒／裝置被占用／無裝置的錯誤處理與替代入口（見 spec §10）
- [x] 拍攝結果經正規化管線以 `ImageBitmap` 傳入編輯器

### 匯入

- [x] 檔案選擇（原生對話框 + HTML input）
- [x] 驗證型別（JPG/PNG/WebP/HEIC/HEIF）與大小上限（25MB）
- [x] EXIF Orientation 修正（`createImageBitmap(..., { imageOrientation: 'from-image' })`）
- [x] HEIC 解碼：libheif WASM（`heic-to` 1.6.7，使用 CSP-safe 入口）→ ImageBitmap `[M]`（授權待上線前確認，見 R5）
- [x] 解碼失敗的錯誤提示與降級
- [x] 正規化：最長邊 > 4096 時等比縮放
- [x] 拖放匯入 `[S]`
- [x] 剪貼簿貼上 `[C]`

**Gate M1**
- [x] 桌機相機可拍攝並進入編輯器（Playwright + fake media device）
- [x] 拒絕權限後可改用匯入（單元測試）
- [x] 匯入 iPhone 格式的 HEIC 照片可正確顯示（E2E，libheif 範例檔）
- [x] 匯入含旋轉 EXIF 的照片顯示方向正確（E2E：1200×1800 → 1800×1200）
- [ ] Windows / macOS / Linux 各至少手動驗證一次相機與 HEIC 匯入（Linux ✅ 實體相機 1280×720；Windows / macOS 待實機）

---

## M2 — 裁切、變形、匯出 MVP

**目標**：打通「照片 → 調整 → 存檔」第一條完整流程。

**狀態**：✅ 完成（2026-12-17）

### 編輯畫布

- [x] 以 Konva 建立 Stage／Layer：原圖層、輔助線層（圓形／方形遮罩以 CSS overlay 呈現，僅影響預覽）
- [x] 平移與縮放（滑鼠拖曳、滾輪縮放）
- [x] 比例切換：1:1、4:5、3:4、16:9（切換時保留主體位置）
- [x] 水平／垂直翻轉
- [x] 重設裁切
- [x] 90° 旋轉 `[S]`、細部旋轉 ±45° `[S]`
- [x] 快捷鍵：重設 `R`、比較 `Space` `[S]`、Undo/Redo `Cmd/Ctrl+Z`

### 匯出

- [x] 離屏 Canvas 合成管線（與預覽共用 `computePlacement`／`drawCrop` 數學）
- [x] PNG 匯出（透明背景保留）
- [x] JPEG 匯出（品質滑桿）與 WebP
- [x] 尺寸：800×800、400×400、2048×2048（另含兩吋證件照 413×531）
- [x] 原生「另存新檔」對話框（IPC → main → `dialog.showSaveDialog` + `fs.writeFile`）
- [x] 取消存檔時靜默返回
- [x] 檔名自動產生：`joysnap-YYYYMMDD-HHmm.png`
- [x] 匯出中 loading 與失敗處理

### 狀態基礎

- [x] Zustand store 骨架（`EditorState`：source、crop、exportSettings；background／cutout／adjustments 於 M3／M4 加入）
- [x] 基本 undo/redo（zundo，保留最近 20 步；拖曳與滑桿操作暫停記錄，避免歷史被灌滿）

**Gate M2**
- [x] 可用相機拍攝 → 裁切 1:1 → 匯出 800×800 PNG（拍攝與匯出分別以 E2E 驗證）
- [x] 圓形遮罩僅影響預覽，方形／圓形輸出選項正確（E2E 驗證圓形 PNG 角落透明、中心不透明）
- [x] Undo/Redo 對裁切操作有效（store 測試）
- [x] 匯出取消不會跳出錯誤（IPC 回傳 null 時靜默返回）

---

## M3 — 去背與背景更換（核心）

**目標**：一鍵去背並更換背景，且可微調。

**狀態**：✅ 完成（2026-12-17）；效能目標未達，見 Gate

### 去背管線

- [x] 安裝 `@imgly/background-removal` 1.7.0（授權 AGPL-3.0，商用發布需評估）
- [x] 建立 `segmentation.worker.ts`（Web Worker），訊息協定：`{ type: 'run', source } → { progress } → { cutout }`
- [x] 以 worker／`segmentationClient` 邊界封裝去背模型（不保留多餘的 provider 介面）
- [x] 載入／處理進度 UI（百分比 + 可取消）
- [x] 模型快取（套件內建 Cache API；userData 快取約 120MB）
- [x] 結果遮罩存入 store（白色 + alpha 的 PNG data URL；為支援筆刷 undo，遮罩快照納入 zundo 歷史）
- [x] 去背失敗的重試與降級（錯誤提示、其他功能仍可用）

### 遮罩微調

- [x] 筆刷工具：前景（還原）／背景（移除）
- [x] 筆刷大小與硬度
- [x] 羽化 (Feather) 滑桿
- [x] 邊緣位移 (Edge Shift) `[C]`
- [x] 遮罩筆刷操作進 undo/redo（以遮罩快照記錄）

### 背景

- [x] 背景模式：透明、純色（色票 + 自訂色）
- [x] 漸層背景（起訖色 + 角度）
- [x] 模糊原背景（blur 強度可調）
- [x] 匯入自訂背景圖 `[S]`
- [x] 背景圖庫：內建 ≥8 種 Canvas 程序化背景（無外部素材／無網路，FR-BG-09，T2）
- [x] 去背開關（on/off 快速比較）
- [x] 前景／背景圖層合成順序與匯出正確

**Gate M3**
- [x] 匯入人像 → 一鍵去背 → 換成純色／透明背景 → 匯出透明 PNG（E2E 驗證 alpha）
- [x] 筆刷可修正頭髮／肩線邊緣，且可 undo（E2E：筆刷移除後中心 alpha=0，Undo 後 > 0）
- [x] 重新啟動 App 後（含模型）第二次去背不需重新下載模型（Cache API 已寫入 ~120MB）
- [x] 一鍵去背 ≤ 15 秒（中階筆電）：INT8 量化模型＋1024px 輸入，本機 E2E 計時斷言 ≤ 15 秒（T10）
- [ ] Windows / macOS / Linux 各至少驗證一次去背結果（Linux ✅；Windows / macOS 待實機）

---

## M4 — 修圖、濾鏡、比較模式

**目標**：讓成品具備基本「好看」的修圖能力。

**狀態**：✅ 完成（2026-12-17）

- [x] 色彩調整管線：亮度、對比、飽和度、色溫（Canvas 2D `ctx.filter`；色溫以 soft-light 疊色）
- [x] 色調／存在感：曝光、亮部、陰影、白色、黑色（LUT）、自然飽和度、清晰度、去朦朧、紋理
- [x] 細節工具：降噪（亮度／色彩）、銳利化遮罩、直方圖
- [x] 曲線（RGB／單通道）、HSL 8 色、顏色分級
- [x] 滑桿元件：拖拉即時預覽、雙擊重設、鍵盤可操作
- [x] 濾鏡預設集：原圖、明亮、柔和、暖色、冷色、黑白、漫畫、線稿、網點、復古、像素化、故障、浮雕、霓虹、油畫、水彩
- [x] 濾鏡套用不影響手動滑桿（濾鏡為基底、滑桿為疊加）
- [x] 銳化（3×3 unsharp 卷積）`[S]`
- [x] 柔化／磨皮（blur 混合）`[S]`
- [x] 比較模式：按住 Space 顯示原圖（同時忽略裁切與調整）
- [x] 匯出管線套用相同調整參數（與預覽共用 `drawForeground`；E2E 以黑白濾鏡驗證匯出像素）
- [ ] 一鍵自動增強（直方圖拉伸）`[C]` → 未實作，列入 Backlog

**Gate M4**
- [ ] 調整滑桿即時（拖曳時 ≥ 30fps）：未量測（每次變更重繪約 500px 畫布）
- [x] 十六個濾鏡在預覽與匯出結果一致：預覽與匯出共用同一渲染函式，E2E 以黑白、漫畫、線稿、網點、復古做像素驗證（其餘以單元測試驗證參數組合）
- [x] 所有調整可重設為預設值（「重設全部」與雙擊單項）

---

## M5 — 尺寸範本、UX 打磨、無障礙、i18n

**目標**：從「能用」到「好用、可交付」。

**狀態**：✅ 完成（2026-12-17）

### 尺寸與匯出

- [x] 尺寸範本 UI：社群 800×800、履歷 400×400、高解析 2048×2048、兩吋證件照 413×531
- [x] 自訂尺寸 `[S]`（64–4096 px 驗證）
- [x] 圓形輸出（透明 PNG 圓角遮罩）`[S]`
- [x] WebP 匯出 `[S]`
- [x] 檔案大小預估與提示 `[C]`（按需預估，避免每次設定變更都重新編碼）

### 草稿與歷史

- [x] 草稿自動保存（IndexedDB，debounce 2s）
- [x] 重開時詢問「繼續上次編輯 / 重新開始」（非阻擋式 banner）
- [x] 「清除本機資料」按鈕
- [x] 進階快捷鍵（undo/redo、重設、比較、`Ctrl/Cmd+E` 匯出；開啟／另存由系統選單）

### UX

- [x] 首次使用 3 步驟引導 `[C]`
- [x] 空狀態、載入狀態、錯誤 toast 統一
- [x] 窄視窗版面（單欄編輯；桌面 app 無手機版）
- [x] 暗色模式 `[S]`
- [x] 處理中的骨架／spinner，不得版面跳動

### 無障礙與 i18n

- [x] 全站焦點管理與 `Tab` 順序；skip link；對話框 focus trap（Radix）
- [x] 圖示按鈕皆有 `aria-label`
- [x] 滑桿 `aria-valuetext`
- [x] 去背進度以 `aria-live` 播報
- [x] 尊重 `prefers-reduced-motion`
- [x] axe-core 掃描並修正 critical/serious 問題（含 primary 色對比調整）
- [x] react-i18next：zh-TW（預設）、en（en 以型別強制與 zh-TW 完整對齊）
- [x] 檢查無遺漏的翻譯 key（`en: TranslationResources` 編譯期檢查）

**Gate M5**
- [x] axe 掃描首頁、編輯器：0 critical / 0 serious
- [x] 單純以鍵盤可完成「匯入 → 裁切 → 去背 → 匯出」（E2E：`e2e/app.spec.ts` keyboard flow；skip link、滑桿、focus trap 一併涵蓋）
- [x] zh-TW 與 en 完整切換，無 key 外洩（E2E 切換驗證）
- [ ] 三平台皆可完成主流程（實機；目前僅 Linux）

---

## M6 — 三平台打包、效能、測試、發布

**目標**：可發布的 v1.0 桌面安裝檔。

**狀態**：🔶 部分完成（2026-12-17）：Linux 安裝檔已建置並驗證；Windows／macOS、簽章、自動更新與效能目標待完成

### 打包與發布

- [x] `electron-builder` 設定（appId、productName JoySnap、圖示、asar；`electron-builder.yml`）
- [x] Windows 安裝檔（NSIS x64）：由 Release workflow 在 windows-latest 建置成功（未實機執行）
- [x] macOS 安裝檔（DMG）：由 Release workflow 在 macos-latest 建置成功（未實機執行）
- [x] Linux 安裝檔（AppImage 128MB + deb 102MB；打包版已驗證啟動、HEIC、去背）
- [x] 應用程式圖示（`build/icon.png`，由 `npm run icon` 產生）與視窗標題
- [x] 版本號與「關於 JoySnap」對話框（顯示 Electron／Chromium／Node 版本）
- [ ] 程式碼簽章 `[C]` ⛓（需 Windows／macOS 憑證）
- [ ] 自動更新 `[C]`（需更新伺服器，且依賴簽章）
- [ ] GitHub Releases 或官網下載頁（Release workflow 已建立，尚未在遠端執行）

### 效能

- [x] Renderer code splitting（CropStage、HEIC 解碼器、去背 worker 均為 lazy chunk）
- [x] 去背模型與 worker 獨立 chunk，lazy load
- [x] 影像處理以 `createImageBitmap` 降低主執行緒負擔
- [x] 冷啟動時間量測（Linux：約 1.07 秒到首頁；Windows／macOS 待量測）
- [x] 大圖（4096px）記憶體壓力測試（4096×4096 匯入 → 2048×2048 匯出成功）
- [x] 收緊 CSP（生產環境移除 `script-src 'unsafe-inline'` 與 `ws:`，保留 WASM 所需 `wasm-unsafe-eval`；HEIC／去背 E2E 通過）
- [x] 去背效能優化至 ≤ 15 秒（25.8s → 19.5s：cross-origin isolation + WASM threads + `proxyToWorker: false`；→ ≤ 15s：`isnet_quint8` INT8 量化模型 84.1→42.3 MB＋1024px 輸入；E2E 計時斷言驗證，T10）

### 測試

- [x] 單元測試：裁切座標、匯出尺寸、遮罩合成、色彩參數、HEIC 流程、檔名（目前 197 個測試）
- [x] 覆蓋率 ≥ 80%（核心影像管線）：98.0% lines／83.6% branches（CI 強制 80% 門檻）
- [x] 專屬影像回歸測試框架（`src/testing/imageRegression.ts` + `src/testing/png.ts` + 14 組核心管線 Golden PNG）
- [x] E2E（Playwright Electron）：
  - [x] 匯入 → 裁切 → 匯出
  - [x] 相機權限拒絕 → 匯入替代（單元測試）
  - [x] 去背失敗 → 重試（E2E 模擬 Worker 錯誤並驗證重試後顯示遮罩，`e2e/app.spec.ts`）
  - [x] HEIC 匯入（fixture 檔案）
- [x] 三平台手動測試清單（`docs/three-platform-manual-test.md`；Linux 已完成，Windows／macOS 實機仍待 Human）

### 發布

- [x] 隱私說明（`PRIVACY.md`：本機處理、無上傳）
- [x] README 與安裝說明（Linux 已建置；Windows／macOS 由 CI 產出）
- [x] v1.0.0 tag（`CHANGELOG.md` 與 `package.json` 已升版至 `1.0.0`）

**Gate M6（= Linux-first v1.0 驗收，對應 spec §13）**
- [ ] AC-1 ~ AC-13 全部通過（AC-6 ✅；未達：AC-7 Windows／macOS 實機，列為實驗性建置）
- [x] 本機 CI 等價檢查綠燈（`npm run verify` 含 `perf:check`／E2E）；遠端 GitHub Actions 尚未實際執行
- [ ] Windows、macOS、Linux 安裝檔皆可下載安裝並通過主流程（Linux ✅；Windows／macOS 為無簽章實驗性建置）

---

## Backlog（v1 之後的迭代方向）

依價值與成本排序，尚未排程：

### 高價值
- [x] 臉部偵測輔助構圖（純本機 YCbCr 膚色連通區啟發式：臉部候選框、比例與置中提示，可開關、僅預覽；MediaPipe 模型列為未來 Human gate；T9）
- [x] 連拍多張挑選
- [x] 多語系擴充（ja、zh-CN）
- [x] 批次匯出多種尺寸（社群 + 履歷一次完成）
- [x] 系統選單與右鍵選單完整整合（開啟最近檔案）

### 品質提升
- [x] 進階磨皮（雙邊濾波 / guided filter）
- [x] 紅眼去除（可選區域筆刷＋強度可調＋還原，T3）
- [ ] 牙齒美白／眼周提亮
- [ ] 頭髮邊緣 AI 修整（更高階 matting 模型）
- [x] 自動白平衡與膚色校正
- [ ] 姿勢／肩線提示

### 體驗
- [x] 背景圖庫（內建程序化背景，≥8 種，T2）
- [ ] 服裝更換（AI，需後端或大模型）
- [x] 專案管理（多草稿）
- [ ] 分享連結（需後端，違反 local-first，須明確 opt-in）
- [ ] 自動更新與程式碼簽章
- [ ] 帳號與雲端同步（opt-in）

### RAW 匯入與影像管線
- [x] Sony ARW 等 RAW 匯入（LibRaw WASM；ARW／CR2／NEF／DNG／RAF／RW2／ORF）
- [ ] 白平衡、曝光與去馬賽克管線（目前使用 LibRaw 預設 sRGB＋相機白平衡）

### PureSignal（專業降噪，獨立功能）
- [x] 專用降噪面板（獨立於一般調整滑桿）
- [x] RAW 域降噪（去馬賽克前）：LibRaw FBDD（關／輕／強）
- [x] 多尺度小波降噪（à trous）
- [x] 高 ISO 預設
- [x] AI 去噪模型評估（`docs/ai-denoise-evaluation.md`；T8，結論：暫不整合，見 Human gate）
- [x] 效能、記憶體與基準測試（`src/features/denoise/benchmark.ts`、`npm run bench:puresignal -- --check`；T5）

---

## 依賴關係與風險追蹤

```
M0 ──▶ M1 ──▶ M2 ──▶ M3 ──▶ M4 ──▶ M5 ──▶ M6
                    │
                    └─ 模型授權確認 ⛓（M3 前完成）
                    └─ HEIC 授權確認 ⛓（M1 前完成）
                    └─ 三平台去背驗證 ⛓（M3 Gate）
```

| # | 風險 | 影響里程碑 | 對策 | 狀態 |
|---|------|-----------|------|------|
| R1 | 去背模型檔大、首次載入久 | M3 | lazy load + 快取 + 進度 UI | 待驗證 |
| R2 | ONNX / WebGL 在部分 GPU 或 Linux 驅動上不相容 | M3 | 早期三平台實測，必要時 WASM 降級 | 待驗證 |
| R3 | 大型照片／低階機器記憶體不足 | M1、M6 | 匯入縮圖上限、及時釋放 Bitmap | 待驗證 |
| R4 | 去背模型商用授權 | M3 / M6 | 盤點授權，必要時更換 | 待確認 |
| R5 | HEIC 解碼授權與專利 | M1 / M6 | 選用開源 WASM 解碼器並盤點授權 | 待確認 |
| R6 | 預覽與匯出不一致 | M2、M4 | 共用 render 管線 + 影像回歸測試 | 設計已納入 |
| R7 | 磨皮效果生硬 | M4 | v1 僅柔化，進階列入 Backlog | 已降級 |
| R8 | Electron 安裝檔較大 | M6 | 可接受；未來評估精簡資源 | 已接受 |

---

## 每週檢查點（建議）

- [ ] 週一：確認本週里程碑與 Git issue 對應
- [ ] 每日：CI 綠燈、勾選完成任務
- [ ] 週五：跑一次 Gate、更新風險表、調整下週範圍

---

## 進度記錄

### 2026-12-25 — Test Oracle / Mutation Eval 納入工作流

| 項目 | 內容 |
|------|------|
| 功能 | 新增可測試模組 `src/testing/mutationEval.ts`（附單元測試 `src/testing/mutationEval.test.ts`）與薄 CLI `scripts/eval-mutations.mjs`（`npm run eval:mutations`）；支援 baseline 先驗、CRLF 保留與唯一匹配檢查、async `spawn` 直接呼叫本機 `vitest.mjs`（跨平台且離線）、`SIGINT`（130）／`SIGTERM`（143）即時終止子程序並還原檔案，以及 fail-loud 錯誤分類 |
| 整合 | 同步更新 `harness/verification.md`（指令表與 V2 檢查清單）與 `default-harness/harness/verification.md` |
| 驗證 | `npm run eval:mutations` ✅（4/4 = 100.0%）、`npm run verify` ✅ |

### 2026-12-24 — Linux-first v1.0.0 收尾（AC-6 ＋ 去背重試 E2E）

| 項目 | 內容 |
|------|------|
| 功能 | 新增 `scripts/check-perf.mjs`（`npm run perf:check`，並納入 `npm run verify`）驗證 `out/renderer/index.html` 入口 JS gzip 大小 ≤ 300 KB；`e2e/app.spec.ts` 新增冷啟動效能預算（DCL/FCP ≤ 2s、load ≤ 3s）與「去背失敗 → 重試」E2E；更新 `README.md`／`roadmap.md`／`harness/verification.md` 標明 Linux-first v1.0.0（Windows／macOS 為無簽章實驗性建置） |
| 驗證 | `npm run perf:check` ✅（262.39 KB / 300 KB gzip）、`npm run verify` ✅、全套 `npm run test:e2e` ✅ |
| 模式 | nanoharness（單模型三 pass 自檢） |

### 2026-12-24 — 臉部偵測輔助構圖（T9）

| 項目 | 內容 |
|------|------|
| 功能 | `src/features/editor/faceComposition.ts`：純本機 YCbCr 膚色＋連通區啟發式，估計最大合理膚色區塊，回傳正規化候選框、中心偏移、臉部占比與 7 種構圖提示；CropStage 預覽顯示綠色虛線框與 `aria-live` 提示文字，僅預覽不影響匯出 |
| 控制 | 裁切分頁「臉部構圖提示」開關（預設關閉，不進 undo 歷史）；四語 i18n 完整 |
| 驗證 | 4 項新版面分析測試 ✅；E2E「shows a local face composition guide without affecting export」✅（portrait.jpg 回報「臉部偏高，建議向下移動」）、`npm run verify` 與全套 E2E 全綠 |
| 取捨 | 為解除「需模型」阻塞，先以無模型啟發式實作；候選框以縮放／位移前的來源估算，縮放或拖曳後可能偏移；MediaPipe Face Detection 仍列為未來 Human gate |
| 模式 | nanoharness（單模型三 pass 自檢） |

### 2026-12-24 — 去背效能 ≤ 15 秒（T10）

| 項目 | 內容 |
|------|------|
| 瓶頸 | `@imgly/background-removal` 預設 `model='medium'`（isnet_fp16，84.1 MB）；`prepareSegmentationSource` 縮至 1536px，但模型 `runInference` 固定 1024×1024，多一次大圖解碼／縮放 |
| 優化 | `segmentationConfig.ts` 改 `model='isnet_quint8'`（INT8 量化，42.3 MB，下載減半）；`MAX_SEGMENTATION_INPUT` 1536 → 1024；維持 `proxyToWorker: false` 與 WASM threads |
| 驗證 | 去背 E2E 由 20.8s 降至 15.3s（含兩次匯出）；新增 AC-5 計時斷言（模型快取後單次去背 ≤ 15,000ms）兩次通過；透明角／中心 alpha、筆刷與 Undo 像素檢查全過；3 項新設定測試 ✅、`npm run verify` 與全套 E2E 全綠 |
| 取捨 | INT8 量化邊緣品質略低於 FP16，但未影響 E2E 遮罩像素檢查；硬體加速仍關閉以避免 GPU 行程大量 canvas 卡頓 |
| 模式 | nanoharness（單模型三 pass 自檢） |

### 2026-12-24 — 程式碼簽章與自動更新（T12，計畫交付／Human gate）

| 項目 | 內容 |
|------|------|
| 交付 | `docs/signing-auto-update-plan.md`：現況盤點、Windows／macOS 憑證與公證需求、更新來源方案（GitHub Releases vs 自管）、S1–S5 實作步驟、風險與回滾 |
| 狀態 | 仍 `blocked: 需憑證／伺服器`；改 spec／PRIVACY、加 `electron-updater`、改 Release workflow、推送 `v1.0.0` tag 與簽章發布皆為 Human gate，未執行 |
| 模式 | nanoharness（單模型三 pass 自檢） |

### 2026-12-24 — 三平台實機驗證（T11，清單交付／實機受阻）

| 項目 | 內容 |
|------|------|
| 交付 | `docs/three-platform-manual-test.md`：三平台安裝、相機／權限、HEIC／RAW、去背／背景、編輯／無障礙、匯出／草稿的手動測試清單與記錄欄位 |
| 現況 | Linux（AppImage／deb）已安裝並跑通主流程＋實體相機 1280×720；Windows NSIS 與 macOS DMG 由 Release workflow 三平台矩陣建置成功，但無對應實機可執行 |
| 狀態 | 清單完成、實機仍 `blocked: 需硬體`；待 Human 提供 Windows 10+／macOS 12+ 實機並回填結果後才可將 AC-7／T11 標為 done |
| 模式 | nanoharness（單模型三 pass 自檢） |

### 2026-12-24 — AI 去噪模型評估（T8）

| 項目 | 內容 |
|------|------|
| 結論 | 暫不整合 AI 去噪模型；授權（MIT／Apache-2.0）非阻礙，成本在模型大小（38–117 MB）、Safari 無 WebGPU、與 local-first 下的 opt-in 下載／spec／PRIVACY 變更 |
| 候選 | NAFNet-SIDD-width32（MIT，FP16 59 MB）、Restormer real denoising（MIT，約 100 MB 需轉 ONNX）、SwinIR-M colorDN σ25（Apache-2.0，54.9 MB 固定 128²）、SCUNet color_real_psnr（Apache-2.0，FP16 37.7 MB，盲真實噪聲；首選） |
| 基線 | 新增 `src/features/denoise/evaluation.ts`＋`scripts/denoise-evaluation.mjs`（`npm run eval:denoise`）：決定性 128² 合成圖＋σ=18 高斯噪聲，PureSignal medium PSNR 25.46 dB／SSIM 0.8076，較 off（23.03 dB／0.4775）明顯改善 |
| 檔案 | `docs/ai-denoise-evaluation.md`、`src/features/denoise/evaluation.{ts,test.ts}`、`scripts/denoise-evaluation.mjs`、`package.json`、roadmap／harness |
| 驗證 | 3 項新品質評估測試 ✅；`npm run verify` 與 E2E 全綠；無新依賴、無網路請求、無產品管線改動 |
| 模式 | nanoharness（單模型三 pass 自檢）；實際整合仍待 Human gate |

### 2026-12-24 — PureSignal 效能／記憶體基準測試（T5）

| 項目 | 內容 |
|------|------|
| 功能 | 新增 `src/features/denoise/benchmark.ts`：決定性合成圖、warmup＋多次中位數量測、heap Δ／RSS 峰值與 2048² 效能／記憶體預算；`scripts/puresignal-benchmark.mjs`＋`scripts/ts-loader.mjs`（Node 直接執行 TS，無新依賴）、`npm run bench:puresignal`（`--check`／`--json`／尺寸參數） |
| 涵蓋 | `estimateNoise`、`applyNoiseReduction`（色彩／亮度）、`waveletDenoise`、`guidedFilter`；256／512／1024／2048 四種尺寸 |
| 驗證 | **5 項新基準測試** ✅；`npm run bench:puresignal -- --check`：5 項 2048² 預算全過（中位數：estimate 93ms、color 2535ms、luma 1534ms、wavelet 1177ms、guided 733ms；RSS 峰值 ≤ 532 MB） |
| 模式 | nanoharness（單模型三 pass 自檢） |

### 2026-12-23 — 專屬影像回歸測試框架（T7）

| 項目 | 內容 |
|------|------|
| 功能 | 新增無外部依賴的 RGBA PNG Golden 編解碼（`src/testing/png.ts`）與像素容差比對框架（`src/testing/imageRegression.ts`），支援 `channelTolerance`、`maxMismatchRatio`、MAE／最大色差診斷與 `UPDATE_GOLDEN=1` 更新機制 |
| 測試 | 新增框架單元測試（`src/testing/imageRegression.test.ts`，7 tests）與核心影像管線 Golden 回歸測試（`src/features/adjustments/imageRegression.test.ts`，14 tests 涵蓋 9 種特效、tone、skinTone/tint、guidedFilter 磨皮、spatial/wavelet 降噪與 radial/redeye 局部遮罩） |
| 模式 | nanoharness（單模型三 pass 自檢） |

### 2026-12-23 — T6 全鍵盤流程 E2E

| 項目 | 內容 |
|------|------|
| 功能 | 新增純鍵盤 E2E：匯入（Tab＋Enter；原生開啟對話框以既有 mock 提供檔案）→ 裁切（縮放滑桿方向鍵）→ 去背（分頁方向鍵＋一鍵去背）→ 匯出（Ctrl+E、Tab 到儲存檔案、Enter） |
| 檔案 | `e2e/app.spec.ts`（`pressTabUntilFocused` helper＋新測試）；`harness/verification.md` AC-10 證據 |
| 驗證 | **21 E2E passed／2 skipped** ✅（新測試 17.2s）、typecheck／lint ✅、241 單元測試 ✅、coverage 97.18% statements／84.49% branches ✅、build ✅ |
| 無障礙 | AC-10 全鍵盤流程自動化；Gate M5「匯入 → 裁切 → 去背 → 匯出」勾選 |
| 備註 | 原生開啟／儲存對話框由既有 Electron mock 提供檔案，觸發按鈕本身仍以鍵盤啟動 |

### 2026-12-23 — 紅眼去除（T3）

| 項目 | 內容 |
|------|------|
| 功能 | 新增 `redeye` 局部遮罩：筆刷塗抹／擦除選取區域、強度 0–100 可調、不支援 invert；`applyLocalMasks` 兩段式先套用所有紅眼遮罩再套其他調整；`isRedDominant` 僅修正紅主導像素（膚色／非紅不變），非破壞性由來源像素重算 |
| 檔案 | `src/features/masks/{types,apply,LocalMasksPanel}.tsx?`、`src/features/editor/CropStage.tsx`、`src/stores/editorStore.ts`、`src/features/drafts/draft.ts`、i18n 四語 |
| 驗證 | **238 單元測試** ✅、覆蓋率 97.18% statements／84.42% branches（`features/masks` 99.07%／86.25%）✅、**20 E2E** ✅（新增：canvas 合成紅眼 PNG → 塗抹去紅 → 匯出中心像素 R 下降、膚色取樣不變 → 擦除後 R 回復） |
| 相容 | 草稿維持 v7（`redeyeIntensity` 為 additive 欄位，舊 v7 缺漏時 `normalizeDraft` 補 100） |
| 備註 | 本機未安裝 `xvfb-run`，E2E 以既有 `DISPLAY=:0` 執行通過 |

### 2026-12-23 — 自動白平衡與膚色校正（T4）

| 項目 | 內容 |
|------|------|
| 功能 | 新增白平衡第二軸 tint 與膚色校正 skinTone，並提供「自動白平衡」一鍵按鈕；`estimateWhiteBalance`（gray-world/白點，偏暖 R>B → temperature 負值；偏綠 G 高 → tint 正值）、`applyTint`（雙向 -100..100）、`applySkinTone`（YCbCr 膚色偵測，僅膚色像素校正）皆為純函數；`Adjustments` 增加 tint/skinTone，`resolveAdjustments` clamp；`render.ts` 像素傳遞順序 tone→tint→skinTone→vibrance→dehaze→hsl→colorGrade→curve→effects，不另寫 preview/export 管線；`applyAutoWhiteBalance` 單一 set（一次 undo）；四語 i18n（tint/skinTone/autoWhiteBalance）。 |
| 檔案 | `src/features/adjustments/{whiteBalance,skinTone,types,render,AdjustmentsPanel}.ts(x)`、`src/stores/editorStore.ts`、`src/features/drafts/draft.ts`、i18n 四語、`spec.md §6.5` |
| 驗證 | 新增 `whiteBalance.test.ts`、`skinTone.test.ts`、`types.test.ts`、`render.test.ts`、`draft.test.ts`、`editorStore.test.ts`、`AdjustmentsPanel.test.tsx`（共 270 單元測試 ✅）；`npm run test:coverage` ≥80%（見 S10 輸出）；E2E 新增「applies auto white balance and reverts with undo」✅（21 passed） |
| 相容 | 草稿維持 v7（`normalizeAdjustments` 缺 tint/skinTone 補 0、非有限數補 0、超出範圍 clamp；舊 v7 可讀） |
| 備註 | 本機未安裝 `xvfb-run`，E2E 以既有 `DISPLAY=:0` 執行通過 |

### 2026-12-23 — nanoharness（單模型模式）

| 項目 | 內容 |
|------|------|
| 內容 | `harness/nanoharness.md`：單模型三頂帽子（Plan／Execute／Check）、self-check Gate、誠實標記（不是獨立 verifier）與 Human gate |
| 差異 | 以程序距離取代模型獨立性：分 pass、從 diff 重讀、重新取證；不派 subagent；每個 Gate 退回上限仍為 2 |
| 適用 | 只有一個模型可用、單一 feature／bug、文件、小型重構；安全審查、發布／簽章仍走 Human gate |
| 驗證 | 文件與連結檢查；無程式行為變更 |

### 2026-12-22 — microharness（P1–P4）

| 項目 | 內容 |
|------|------|
| 內容 | `AGENTS.md` 入口；`harness/`（playbook、角色契約、驗證矩陣、模型路由）；`opencode.jsonc` Gateway（subagent 白名單、edit／shell 權限）；`.opencode/agents/` 四個角色；`npm run verify` 並接入 CI |
| 延伸 | P4：`/verify` command、`joysnap-release` skill；模型路由可依環境調整（bake-off 可選） |
| 驗證 | P1–P3 各由獨立 verifier 驗收通過；`npm run verify` 綠燈（rebased 後 197 測試、96.78% statements／84.27% branches） |
| 路由 | Commander（session 模型）→ planner（nemotron，重）、verifier（big-pickle，中）、executor（deepseek，重）、reviewer（muse，重） |
| 備註 | `default-harness/` 為供其它專案使用的空白模板 |

### 2026-12-22 — PureSignal：色彩優先降噪與 ISO 設定檔

| 項目 | 內容 |
|------|------|
| 功能 | 色彩優先降噪（YCbCr，Cb／Cr 以亮度引導的 guided filter）、亮度 guided 降噪、自動雜訊估計、小波閾值依估計雜訊調整、ISO 100–12800 起始預設 |
| 檔案 | `src/features/denoise/{noiseProfile,noiseReduction,waveletDenoise,PureSignalPanel}.ts(x)`、`src/lib/boxBlur.ts`、i18n |
| 驗證 | **197 單元測試** ✅、覆蓋率 96.8% statements／84.3% branches ✅、18 E2E ✅（PureSignal 測試加入 ISO 3200 設定檔檢查） |
| 效能 | 盒狀模糊改為可分離滑動窗口（O(n)、低記憶體）；大圖降噪仍以全解析度處理 |

### 2026-12-22 — 進階磨皮（guided filter）

| 項目 | 內容 |
|------|------|
| 功能 | 「柔化」改用以亮度為引導的 guided filter（積分圖盒狀模糊），保留五官與髮絲邊緣、抹平膚色雜訊 |
| 檔案 | `src/features/adjustments/{skinSmoothing,render}.ts`、`skinSmoothing.test.ts` |
| 效能 | 在縮圖（最長邊 1024px）上計算後放大混合，避免 4K 匯出時的全解析度成本 |
| 驗證 | **187 單元測試** ✅、覆蓋率 96.7% statements／83.7% branches ✅、18 E2E ✅ |

### 2026-12-21 — 最近開啟檔案與右鍵選單

| 項目 | 內容 |
|------|------|
| 功能 | 檔案選單新增「開啟最近使用…」（最多 8 筆、可清除）；右鍵選單整合剪貼簿操作與開啟／最近使用／匯出 |
| 檔案 | `electron/main/{recentFiles,menu,ipc,index}.ts`、`electron/preload/index.ts`、`src/types/ipc.ts`、`App.tsx` |
| 儲存 | 最近檔案清單存於 userData 的 `recent-files.json`；開啟檔案後即時重建選單 |
| 驗證 | **183 單元測試** ✅、18 E2E ✅（新增：透過選單開啟兩張照片，再從「最近使用」切回前一張） |

### 2026-12-21 — 多草稿管理

| 項目 | 內容 |
|------|------|
| 功能 | 草稿改為以 id 儲存，可同時保留多個專案；首頁列出草稿（名稱、時間、來源）可開啟或刪除；匯入新照片會建立新草稿，不再覆蓋上一個 |
| 檔案 | `src/features/drafts/{draft,useDraftAutosave,DraftList}.tsx?`、`App.tsx`、`HomeView.tsx`、i18n |
| 驗證 | **183 單元測試** ✅、17 E2E ✅（新增：兩個草稿並存 → 從清單重開舊草稿） |
| 相容 | 舊版單一 `current` 草稿會自動補上 id／name 並遷移，不升 DB 版本 |

**已知事項**

- 草稿名稱目前取自來源檔名，尚未提供重新命名。

### 2026-12-21 — 連拍 3 張挑選

| 項目 | 內容 |
|------|------|
| 功能 | 相機可切換連拍，一次拍 3 張（間隔 180ms）並以縮圖挑選；單拍流程不變 |
| 檔案 | `src/features/capture/CameraView.tsx`、i18n（4 語） |
| 驗證 | **182 單元測試** ✅、16 E2E ✅（fake camera：開啟連拍 → 拍 3 張 → 選第 2 張 → 使用） |

### 2026-12-21 — 多語系：日文與簡體中文

| 項目 | 內容 |
|------|------|
| 功能 | 新增 ja、zh-CN 介面；語言切換改為四語下拉；Electron 選單與原生對話框同步四語 |
| 檔案 | `src/i18n/{index,ja,zh-CN}.ts`、`language-toggle.tsx`、`electron/main/{menu,ipc}.ts` |
| 驗證 | **182 單元測試** ✅、15 E2E ✅（語言切換改為四語流程） |
| 型別 | ja／zh-CN 以 `TranslationResources` 強制與 zh-TW 完整對齊，缺 key 會在編譯期失敗 |

### 2026-12-21 — 批次匯出多尺寸

| 項目 | 內容 |
|------|------|
| 功能 | 匯出對話框可勾選多個尺寸（預設社群＋履歷），選擇資料夾後一次輸出；沿用目前格式／品質／圓形設定，檔名加上尺寸後綴 |
| 檔案 | `ExportDialog.tsx`、`exportImage.ts`、`src/types/ipc.ts`、`electron/{main/ipc,preload/index}.ts`、i18n |
| 驗證 | **182 單元測試** ✅、覆蓋率 96.6% statements／83.8% branches ✅、15 E2E ✅（新增資料夾內容檢查） |
| 安全 | 資料夾由 Main 行程的原生對話框決定；檔名以 `basename` 過濾並自動避免同名覆蓋 |

### 2026-12-21 — 修正：主體遮罩取樣順序

- 局部遮罩改在去背合成**之後**套用，主體遮罩才能取樣到去背結果的 alpha（先前取到的仍是未去背、全不透明的原因）。
- 新增回歸測試：確認讀取像素發生在遮罩合成之後。
- 驗證：**181 單元測試** ✅、覆蓋率 96.6% statements／83.7% branches ✅、14 E2E ✅。

### 2026-12-21 — 局部遮罩：筆刷

| 項目 | 內容 |
|------|------|
| 功能 | 筆刷遮罩：在畫布上塗抹／擦除、可反轉，接續既有的局部曝光／對比／飽和度／色溫；筆刷大小與硬度可調 |
| 檔案 | `src/features/masks/{types,apply,LocalMasksPanel,BrushMaskOverlay}.ts(x)`、`CropStage.tsx`、store、i18n |
| 驗證 | **180 單元測試** ✅、覆蓋率 96.3% statements／83.4% branches ✅、14 E2E ✅（新增塗抹＋Undo） |
| 草稿 | 沿用 `localMasks` 欄位；筆刷點陣以 `Uint8Array` 儲存，不需升 schema 版本 |

**已知事項**

- 筆刷遮罩以最長邊 512px 的點陣儲存；匯出時由遮罩解析度取樣，因此邊緣是大圖放大後的柔和筆觸。
- 選取筆刷遮罩時畫布進入塗抹模式，需先選其他遮罩（或不選）才能拖曳影像。

### 2026-12-21 — Phase B：局部遮罩（線性／徑向）

| 項目 | 內容 |
|------|------|
| 功能 | 線性／徑向／主體遮罩、反轉、每個遮罩獨立的曝光／對比／飽和度／色溫 |
| 檔案 | `src/features/masks/{types,apply,LocalMasksPanel}.ts(x)`、store、render、export、draft、i18n |
| 驗證 | **175 單元測試** ✅、覆蓋率 96.3% statements／82.9% branches ✅、11 E2E ✅ |
| 草稿 | 新增 `localMasks` 欄位（舊草稿以預設值還原，不升版本） |

**已知事項**

- 遮罩位置可直接在畫布拖曳，尺寸／羽化仍以滑桿控制。

### 2026-12-21 — PureSignal：多尺度小波降噪

| 項目 | 內容 |
|------|------|
| 功能 | à trous 小波 3 層軟閾值降噪（亮度），保留強邊緣 |
| 檔案 | `src/features/denoise/waveletDenoise.ts`、`render.ts`、`PureSignalPanel.tsx`、i18n |
| 驗證 | **165 單元測試** ✅、覆蓋率 96.4% statements／82.9% branches ✅、11 E2E ✅ |
| 草稿 | schema 升到 **v7** |

### 2026-12-21 — PureSignal：RAW 域降噪（FBDD）

| 項目 | 內容 |
|------|------|
| 功能 | RAW 來源可在 PureSignal 選擇 關／輕／強，重新解碼時套用 LibRaw FBDD，並保留目前的編輯 |
| 檔案 | `rawFile.ts`、`imageFile.ts`、`PureSignalPanel.tsx`、`editorStore`（`replaceSource`）、i18n |
| 驗證 | **161 單元測試** ✅、覆蓋率 96.2% statements／82.8% branches ✅、E2E：真實 Sony ARW 重新解碼降噪成功（約 38 秒含兩次解碼） |

**已知事項**

- `rawOriginal` 只保留在本次工作階段；草稿還原後需重新匯入 RAW 才能再次解碼降噪。
- AI 去噪模型評估已完成（T8／`docs/ai-denoise-evaluation.md`）；實際整合仍待 Human gate（模型分发、WebGPU 降級、spec／PRIVACY 更新）。

### 2026-12-21 — RAW 匯入（Sony ARW 等）

| 項目 | 內容 |
|------|------|
| 新增依賴 | `libraw-wasm` 1.6.0（ISC；LibRaw WASM，於 Web Worker 解碼） |
| 功能 | ARW／CR2／NEF／DNG／RAF／RW2／ORF 匯入；輸出 sRGB、使用相機白平衡；RAW 檔案上限 150MB |
| 驗證 | `typecheck`／`lint` ✅、**160 單元測試** ✅、E2E：真實 Sony ARW 匯入成功（約 13 秒；fixture 由環境變數提供） |
| 說明 | 31MB ARW 樣本不進 repo；以 `JOYSNAP_ARW_FIXTURE=/path/to/file.ARW npm run test:e2e` 執行 |

**已知事項**

- RAW 域降噪、專用白平衡／曝光控制仍在 PureSignal 的 roadmap 中。
- RAW 解碼依賴 WebAssembly 多執行緒（cross-origin isolation 已啟用）。

### 2026-12-21 — PureSignal 專屬面板

| 項目 | 內容 |
|------|------|
| 功能 | 降噪獨立成 PureSignal 分頁：輕度／中度／強度預設、亮度／色彩降噪滑桿、關閉 |
| 檔案 | `src/features/denoise/{PureSignalPanel.tsx,noiseReduction.ts,noiseReduction.test.ts}`、EditorView、i18n |
| 驗證 | **153 單元測試** ✅、覆蓋率 96.2% statements／81.6% branches ✅、12 E2E ✅（含 PureSignal 預設匯出） |

### 2026-12-21 — Phase A 完成：曲線、HSL、顏色分級

| 項目 | 內容 |
|------|------|
| 功能 | 曲線（RGB + 單通道，可拖曳控制點）、HSL 8 色（色相／飽和度／亮度）、陰影／中間調／亮部顏色分級 |
| 檔案 | `curve.ts`、`hsl.ts`、`colorGrade.ts`、`CurveEditor.tsx`、`HslPanel.tsx`、`ColorGradePanel.tsx`、`render.ts`、store、i18n |
| 驗證 | **153 單元測試** ✅、覆蓋率 96.2% statements／81.6% branches ✅、11 E2E ✅ |
| 草稿 | schema 升到 **v6** |

Phase A 規劃項目至此全部完成（色調、存在感、降噪、銳化遮罩、直方圖、曲線、HSL、顏色分級）。

### 2026-12-21 — Phase A 第二批：降噪、銳化遮罩、直方圖

| 項目 | 內容 |
|------|------|
| 功能 | 亮度／色彩降噪、銳利化遮罩、來源影像直方圖 |
| 檔案 | `src/features/adjustments/{noiseReduction.ts,render.ts,Histogram.tsx,AdjustmentsPanel.tsx}`、i18n |
| 驗證 | **141 單元測試** ✅、覆蓋率 97.0% statements／82.7% branches ✅、11 E2E ✅ |
| 草稿 | schema 升到 **v5** |

**未完成（Phase A 剩餘）**

- 曲線 (Tone Curve)、HSL 8 色、顏色分級。

### 2026-12-21 — Phase A：色調與存在感工具

| 項目 | 內容 |
|------|------|
| 功能 | 曝光、亮部、陰影、白色、黑色（LUT）、自然飽和度、清晰度、去朦朧、紋理 |
| 檔案 | `src/features/adjustments/{tone,presence,localContrast}.ts`、`render.ts`、`AdjustmentsPanel.tsx`、i18n |
| UI | 調整面板改為分組：色調／色彩／存在感／細節／特效 |
| 驗證 | **136 單元測試** ✅、覆蓋率 96.7% statements／83.2% branches ✅、11 E2E ✅ |
| 草稿 | schema 升到 **v4** |

**未完成（Phase A 剩餘）**

- 曲線 (Tone Curve)、HSL 8 色、顏色分級、雜色減少、銳利化遮罩、直方圖。

### 2026-12-21 — 延伸特效：網點、復古、像素化、故障、浮雕、霓虹

| 項目 | 內容 |
|------|------|
| 功能 | 八個新特效與濾鏡預設（網點、復古、像素化、故障、浮雕、霓虹、油畫、水彩），全部可獨立調整強度 |
| 檔案 | `src/features/adjustments/{halftone,vintage,pixelate,glitch,emboss,neon,oilPaint,watercolor}.ts`、`render.ts`、`types.ts`、`AdjustmentsPanel.tsx`、`photoEffects.test.ts`、i18n |
| 驗證 | **125 單元測試** ✅、覆蓋率 98.4% statements／80.4% branches ✅、E2E（網點、復古匯出）✅ |
| 管線 | 所有特效共用一次 `getImageData`／`putImageData`，依序套用 |
| 草稿 | schema 升到 **v3**（`Adjustments` 新增六個欄位） |

**已知事項**

- 已 **全面停用硬體加速**（`app.disableHardwareAcceleration()`）：此環境內建顯示的 GPU 行程在多次 canvas 操作後會嚴重卡頓（8 次匯出從 200ms 變 10s；軟體渲染則維持 200ms、heap 無成長）。這是環境圖形堆疊的問題，不是 App 的記憶體洩漏。
- 油畫（Kuwahara）在 4K 匯出較慢；超過 8M 像素時自動改用 radius 1。

### 2026-12-20 — 線條化（Line art）

| 項目 | 內容 |
|------|------|
| 需求 | 使用者澄清「樣板」指的是線條化，不是裝飾外框（PR #8 已關閉） |
| 功能 | 新增「線稿」濾鏡與「線條化」滑桿（Sobel 邊緣 → 白底黑線，0–100 混合） |
| 檔案 | `src/features/adjustments/lineArt.ts`、`types.ts`、`render.ts`、`AdjustmentsPanel.tsx`、i18n |
| 驗證 | 107 單元測試 ✅、覆蓋率 98.5% statements／82.9% branches ✅、線稿匯出 E2E ✅（人工檢視輸出為鉛筆素描風） |

### 2026-12-20 — 漫畫濾鏡與漫畫化效果

| 項目 | 內容 |
|------|------|
| 功能 | 新增「漫畫」濾鏡 preset 與漫畫化管線（色彩量化 + Sobel 描邊，強度滑桿 0–100） |
| 檔案 | `src/features/adjustments/comic.ts`、`types.ts`、`render.ts`、`AdjustmentsPanel.tsx`、i18n |
| 驗證 | `typecheck`／`lint` ✅、**103 單元測試** ✅（`comicize` 4 項）、覆蓋率 97.5% statements ✅、濾鏡 E2E（黑白→漫畫→匯出）✅ |
| 其他 | 草稿 schema 版本升到 **2**（`Adjustments` 新增 `comic` 欄位，舊草稿會丟棄） |

### 2026-12-19 — 元件拆分、HistorySlider 解耦、錯誤碼 i18n、核心管線覆蓋率

| 項目 | 內容 |
|------|------|
| 來源 | 第二輪 review 的剩餘項目 |
| 驗證 | `typecheck`／`lint` ✅、**99 單元測試** ✅、核心管線覆蓋率 **98.0% lines** ✅、11 E2E ✅ |

**變更**

- `CutoutPanel` 拆分為 `CutoutControls`／`BrushSettings`／`BackgroundSettings`，共用 `controls.tsx`（`SliderRow`／`ColorRow`）。
- `HistorySlider` 不再直接依賴 store：改由呼叫端注入 `historyTransactionHandlers`。
- 去背錯誤改為錯誤碼（`CutoutErrorCode`：`worker`／`unknown`）＋ i18n 文案；技術細節只寫入 console。
- 覆蓋率範圍擴大到核心影像管線（`src/lib`、adjustments、background render、mask、transform、exportImage、imageFile）：statements 98.0%、branches 83.6%、functions 97.9%、lines 98.0%（CI 門檻 80%）。
- 新增測試：`mask`、`background/render`、`adjustments/render`、`exportImage`、`imageFile` 載入流程、`drawCrop`。

**仍未完成（受阻或待後續）**

- **HEIC 方向 fixture**：需要含 irot／imir 的 HEIC 樣本，環境沒有產生工具；風險已記錄於 spec §15。
- **三平台實機**：安裝檔已在 CI 產出，但沒有 Windows／macOS 機器可實際執行。
- **去背 15 秒**：已達標（INT8 量化模型＋1024px 輸入，E2E 計時斷言；見 2026-12-24 T10 進度）。
- **簽章／自動更新**：需要 Windows／macOS 憑證與更新伺服器。

### 2026-12-19 — Code review 第二輪：修正

| 項目 | 內容 |
|------|------|
| 來源 | `mattpocock/skills@code-review` 第二輪（固定點 `337002c`）Standards + Spec 報告 |
| 驗證 | `typecheck`／`lint` ✅、63 單元測試 ✅、11 E2E ✅ |

**修正**

- 旋轉 cover 數學改為將裁切框投影回影像座標（斜角也能完全覆蓋，附 45° 測試）。
- 生產環境 `will-navigate` 改為明確比對 `app://bundle`（Node 的 URL 對此 scheme 的 origin 是 `"null"`）。
- Space 衝突：全域快捷鍵檢查 `defaultPrevented`；筆刷聚焦時停用單鍵快捷鍵（`R`／Space）。
- 滑桿拖曳改為 **history 交易**：拖曳期間照常記錄，放開時 squash 成單一 undo 步驟（原本 pause/resume 會讓拖曳完全不可 undo）。
- 文件同步：移除 `SegmentationProvider` 的過時敘述、更新測試數；無 `mediaDevices` 時隱藏相機入口。
- Main 行程的原生對話框標題／filter 跟隨選單語言。
- 去背錯誤 UI 只顯示翻譯後標題，技術細節寫入 console。
- 重複程式碼：`drawCrop` 改用 `drawImageWithPlacement`；相機拍攝統一走 `canvasToBlob` 並正確鏡像；筆刷鍵盤改用 `clamp` 與方向 map（移除恆為 true 的 `enabled` 參數）。
- `imageFile` 編碼失敗重新包成 `ImageLoadError('ENCODE_FAILED')`；protocol 的 MIME 表改名 `CONTENT_TYPE_BY_EXTENSION`。

**尚未處理（第二輪報告）**

- `CutoutPanel` 拆分、`HistorySlider` 與 store 的耦合、`BrushOverlay` props 收斂、store `partialize`／`equality` 知識重複。
- 去背錯誤碼化 i18n（目前僅隱藏技術細節）。
- 核心影像管線覆蓋率（`src/features` 約 35%）、HEIC 方向 fixture、三平台實機、去背 15 秒、簽章／自動更新。

### 2026-12-19 — 筆刷鍵盤操作與覆蓋率量測

| 項目 | 內容 |
|------|------|
| 里程碑 | M5／M6 收尾（review deferred 項目） |
| 新增依賴 | `@vitest/coverage-v8`（dev） |
| 驗證 | `typecheck`／`lint` ✅、62 單元測試 ✅、`src/lib` 覆蓋率 100% ✅、11 E2E ✅ |

**變更**

- `BrushOverlay` 可聚焦：方向鍵移動筆刷游標（Shift 加速）、Enter／Space 塗抹、`[`／`]` 調整大小；每次塗抹為一個 undo 步驟。
- 鍵盤邏輯抽成 `useBrushKeyboard` hook，附單元測試（移動、邊界、塗抹、尺寸、停用）。
- 新增 `npm run test:coverage`，CI 的 quality job 改跑覆蓋率（門檻 80%，目前 100%）。
- `src/lib` 補上 `math`／`canvas` 測試。

**已知事項**

- 裁切框平移仍以拖曳為主（縮放／旋轉已有滑桿）。
- 三平台實機驗證仍待補。

### 2026-12-19 — 三平台打包驗證（Release workflow 成功）

| 項目 | 內容 |
|------|------|
| 觸發 | `gh workflow run Release --ref main`（run `50467231153`） |
| 結果 | ✅ Ubuntu／Windows／macOS 三個 runner 全部成功 |
| 產物 | Windows 120MB、Linux 228MB（AppImage + deb）、macOS 122MB |
| 意義 | NSIS／DMG／AppImage／deb 皆能在對應平台建置；皆未簽章 |

**已知事項**

- 安裝檔尚未在 Windows／macOS 實機安裝與操作（沒有對應機器可驗證）。
- 產物目前是 workflow artifacts，尚未發布到 GitHub Releases（尚未建立 `v*` tag）。
- 程式碼簽章、自動更新仍未設定。

### 2026-12-19 — 去背效能：cross-origin isolation（25.8s → 19.5s）

| 項目 | 內容 |
|------|------|
| 目標 | M6 效能項目：去背 ≤ 15 秒 |
| 變更 | Renderer 改由自訂 `app://` protocol 提供（COOP `same-origin`、COEP `credentialless`）；Vite dev server 加上相同標頭；去背 worker 設定 `proxyToWorker: false` |
| 結果 | `crossOriginIsolated = true`、SharedArrayBuffer 可用；去背 **25.8s → 19.5s**（FP16）。量化模型 + threads 約 17s（未採用，品質較低） |
| 驗證 | 49 單元測試 ✅、11 E2E（HEIC、去背、匯出、草稿、無障礙）✅ |

**已知事項**

- 仍未達 15 秒；剩餘瓶頸為模型推論本身。
- 後續方向：更小模型、降低輸入解析度、WebGPU 調校，或接受量化模型。
- `app://` protocol 只在生產環境使用；開發模式仍由 Vite dev server 提供頁面。

### 2026-12-17 — M6 部分完成 🔶（Linux 打包與發布管線）

| 項目 | 內容 |
|------|------|
| 里程碑 | M6（打包、效能、測試、發布） |
| 新增依賴 | `electron-builder` 26.18（dev） |
| 產出 | `release/JoySnap-0.1.0-linux-x86_64.AppImage`（128MB）、`release/JoySnap-0.1.0-linux-amd64.deb`（102MB） |
| 驗證 | `typecheck`／`lint`／`test`／`build`／E2E 全綠；**打包版**啟動、HEIC 匯入、去背皆通過 |
| 冷啟動 | Linux 約 **1.07 秒**到首頁 |
| 大圖壓力測試 | 4096×4096 匯入 → 2048×2048 匯出成功 |
| 初始 Bundle | 225 KB gzip（≤ 300 KB） |

**決策與調整**

- 使用 `electron-builder`；Linux 產出 AppImage + deb，Windows（NSIS）與 macOS（DMG）由 `.github/workflows/release.yml` 的三平台矩陣建置。
- 打包內容只含 `out/` 與 `package.json`（排除 `node_modules`；Main 行程僅使用 Electron 內建模組）。
- 圖示由 `scripts/generate-icon.mjs` 以純 Node 產生（1024×1024 PNG，漸層＋星形）。
- 生產環境 CSP 由 Vite 外掛在 build 時替換；開發環境保留 HMR 所需來源。
- CI 新增 E2E job（`xvfb-run`）；專案尚未 push 到 GitHub，因此未在遠端驗證。
- 「關於 JoySnap」對話框顯示版本與 Electron／Chromium／Node 版本。
- `homepage` 暫為 `https://joysnap.app`（deb 需要），上線前需替換為正式網址。

**已知事項**

- **Windows／macOS 安裝檔尚未建置與實機驗證**（需在對應平台或 CI runner 完成）。
- **程式碼簽章與自動更新未設定**（需憑證與更新伺服器）。
- 去背效能仍約 **25.8 秒**（目標 15 秒）。
- `npm audit`：生產依賴 2 個 high（`@imgly` 間接依賴 `zod`），另有 dev 工具鏈的 moderate／high；未自動修復。
- **v1.0.0 tag 尚未建立**，等待最終驗收。

### 2026-12-17 — 調查：拍照後一鍵去背閃退（未能重現，已加防護）

- **回報**：拍照 → 一鍵去背 → 閃退。
- **重現嘗試（Linux）**：fake camera 與實體相機、單次與連續兩次去背皆正常；無 crash dump，journal 無 OOM kill 記錄。
- **強化**：
  - 去背輸入先縮至最長邊 **1536px**，降低記憶體峰值。
  - 去背 worker 發生錯誤時會拒絕請求並重建 worker（不再卡在「處理中」）。
  - Main 行程新增 crash 記錄（`userData/crash.log`）；Renderer 崩潰時顯示「重新載入／結束」對話框，並追蹤 `child-process-gone`、`unresponsive`。
- **後續**：若再次發生，請提供 `crash.log` 與終端機輸出。

### 2026-12-17 — M5 完成 ✅

| 項目 | 內容 |
|------|------|
| 里程碑 | M5（尺寸範本、UX、無障礙、i18n） |
| 新增依賴 | `react-i18next`、`i18next`、`idb`、`axe-core`（測試） |
| 驗證 | `typecheck` ✅ ｜ `lint` ✅ ｜ `test` ✅（9 檔 / 46 測試）｜ `build` ✅ ｜ Electron E2E ✅（11 測試） |
| E2E 新增 | 草稿自動保存＋重啟續用、axe 0 critical/serious、zh-TW↔en 切換、鍵盤 skip link、滑桿鍵盤操作 |
| Bundle | 初始 Renderer 225 KB gzip（≤ 300 KB）；CropStage 187 KB；去背 worker 263 KB；HEIC 774 KB |

**決策與調整**

- 介面語言預設 **zh-TW**（依規格，不跟隨系統語言），可切換 en；`en` 資源以 `TranslationResources` 型別強制與 zh-TW 對齊。
- Electron 選單語言透過 IPC（`app:set-language`）跟隨介面語言；啟動時 Renderer 會主動同步。
- 草稿存於 IndexedDB：來源 Blob、遮罩 data URL、背景圖 data URL、裁切／去背／調整／匯出設定；自動保存 debounce 2 秒。
- 草稿續用採**非阻擋式 banner**，避免每次啟動都被 modal 打斷。
- 匯出新增自訂尺寸與「按需」檔案大小預估（避免每次變更都重新編碼）。
- 無障礙：skip link、切換畫面後聚焦 main、`aria-valuetext`、`prefers-reduced-motion`、E2E 內建 axe 掃描；primary 色加深以通過對比。
- 隱藏檔案輸入的 `aria-label` 改為固定的 `home.fileInputLabel`（遷移 i18n 時曾改動而導致 E2E 失敗）。

**已知事項**

- 「純鍵盤完成完整流程」尚未自動化（skip link、滑桿、focus trap 已驗證）。
- Windows／macOS 實機未驗證。
- 草稿存放在 userData 的 IndexedDB；首頁提供「清除本機資料」。
- 選單語言在 Renderer 載入前暫以系統語言顯示，載入後同步。

### 2026-12-17 — M4 完成 ✅

| 項目 | 內容 |
|------|------|
| 里程碑 | M4（修圖、濾鏡、比較模式） |
| 新增依賴 | 無 |
| 驗證 | `typecheck` ✅ ｜ `lint` ✅ ｜ `test` ✅（8 檔 / 43 測試）｜ `build` ✅ ｜ Electron E2E ✅（7 測試） |
| E2E 涵蓋 | 黑白濾鏡匯出後中心區域 RGB 相等；重設後與濾鏡結果有明顯差異 |
| Bundle | 初始 Renderer 192 KB gzip（≤ 300 KB）；CropStage 187 KB；去背 worker 263 KB；HEIC 774 KB |

**決策與調整**

- 調整只套用在**前景（人物／照片）**，不影響更換後的背景色；去背關閉時前景即整張照片。
- 濾鏡為基底、滑桿為疊加：`resolveAdjustments(filterId, manual)` 統一計算，預覽與匯出共用。
- 色溫以 `soft-light` 暖／冷色疊加近似；銳化為 unsharp 卷積；柔化為模糊混合。
- 調整參數與濾鏡也納入 zundo 歷史（`crop`、`mask`、`adjustments`、`filterId`）。
- 比較模式（Space）同時忽略裁切、去背與調整，顯示原始照片。

**已知事項**

- 滑桿拖曳 FPS 未實際量測（Gate 保留未勾選）。
- 自動增強 `[C]` 未實作。
- 六個濾鏡只有「黑白」有匯出像素驗證；其餘依賴共用管線與參數單元測試。
- Windows／macOS 實機未驗證。

### 2026-12-17 — 修正：相機「重拍」後畫面卡住

- **症狀**：拍攝後按「重拍」，相機預覽變黑、操作看似當掉。
- **原因**：顯示拍攝結果時 `<video>` 被卸載；重拍後新的 video 元素沒有重新接上 `MediaStream`（`srcObject` 遺失）。
- **修正**：video 永遠保留在 DOM，拍攝結果改以覆蓋層顯示。
- **驗證**：fake camera E2E 加入「拍攝 → 重拍 → 再拍 → 使用」；實體相機（Linux）完整流程含二次進出相機與匯出通過。

### 2026-12-17 — M3 完成 ✅（效能目標未達）

| 項目 | 內容 |
|------|------|
| 里程碑 | M3（去背與背景更換） |
| 新增依賴 | `@imgly/background-removal` 1.7.0、`onnxruntime-web` 1.21.0 |
| 驗證 | `typecheck` ✅ ｜ `lint` ✅ ｜ `test` ✅（6 檔 / 35 測試）｜ `build` ✅ ｜ Electron E2E ✅（6 測試） |
| E2E 涵蓋 | 真實模型去背、透明背景匯出（角落 alpha=0）、純色背景（角落 alpha=255）、筆刷移除後 Undo 還原 |
| Bundle | 初始 Renderer 190 KB gzip；CropStage 187 KB；去背 worker 263 KB；HEIC 774 KB（均 lazy） |
| 去背耗時 | 本機約 **25.8 秒**（模型已快取），未達 15 秒目標 |

**決策與調整**

- 去背在 **Web Worker** 執行；模型與 WASM 由 `https://staticimgly.com` 下載、Cache API 快取（userData 約 120MB）。CSP `connect-src` 已加入該來源。
- 遮罩以「白色 + alpha」PNG 表示（`destination-in` 只看 alpha）；筆刷「還原」用 `source-over`、「移除」用 `destination-out`。
- 羽化與邊緣位移在遮罩解析度（上限 1024px）處理；預覽與匯出共用 `drawBackground`／`drawForeground`，確保所見即所得。
- 遮罩快照（data URL）納入 zundo 歷史，只追蹤 `crop` 與 `mask`，上限 20 步。
- 去背使用預設 `isnet_fp16` 模型；實測 WebGPU（28.1s）與量化模型（24.3s）無顯著加速，故保留品質較好的預設值。
- 取消去背會終止 worker；下次使用重新載入快取模型。

**已知事項**

- **效能未達標**：25.8s > 15s；可能原因為未啟用 cross-origin isolation（WASM 單執行緒）。M6 優化方向：COOP/COEP 多執行緒、ONNX 參數調校、較小模型或降解析度。
- **授權**：`@imgly/background-removal` 為 **AGPL-3.0**；閉源商用發布需向 IMG.LY 取得商業授權或遵循 AGPL。
- `npm audit` 回報其間接依賴 `zod < 4.6.6` 有 high 等級 advisory；`audit fix` 會降級套件，暫不處理，待上游更新。
- Windows／macOS 實機未驗證。

### 2026-12-17 — M2 完成 ✅

| 項目 | 內容 |
|------|------|
| 里程碑 | M2（裁切、變形、匯出 MVP） |
| 新增依賴 | `konva`／`react-konva`、`zustand`、`zundo` |
| 驗證 | `typecheck` ✅ ｜ `lint` ✅ ｜ `test` ✅（6 檔 / 32 測試）｜ `build` ✅ ｜ Electron E2E ✅（5 測試） |
| E2E 涵蓋 | 殼層＋IPC、HEIC、EXIF、fake camera、800×800 PNG 匯出、圓形透明 PNG（角落 alpha=0）、JPEG 匯出 |
| Bundle | 初始 Renderer 184 KB gzip（≤ 300 KB）；裁切畫布 lazy chunk 186 KB；HEIC 解碼器 774 KB（僅需要時載入） |

**決策與調整**

- 裁切數學集中在 `src/features/editor/transform.ts`：`computePlacement`／`drawCrop` 同時供 Konva 預覽與離屏匯出使用，保證所見即所得。
- 位移以裁切框比例（而非像素）儲存，視窗縮放與不同匯出解析度結果一致。
- 圓形遮罩以 CSS overlay 呈現（僅預覽）；匯出對話框另有「圓形輸出」選項，輸出透明 PNG。
- Konva 畫布改為 lazy chunk（React.lazy + Suspense），使初始 bundle 維持在效能預算內。
- zundo 只追蹤 `crop`（`partialize`），上限 20 步；拖曳與滑桿操作期間 `pause()`，放開後 `resume()`，避免歷史被高頻事件灌滿。
- 匯出管線支援 PNG／JPEG／WebP 與四種尺寸預設；圓形輸出固定 PNG、JPEG 先填白底。

**已知事項**

- Windows／macOS 實機仍未驗證（沿用 M1 Gate 的未勾選項）。
- 遮罩形狀目前不會自動套用到匯出（需在匯出對話框勾選圓形輸出），此為刻意設計。
- E2E 以 Playwright 覆寫 Main 行程的 `dialog.showSaveDialog`，不需人工操作原生對話框。

### 2026-12-17 — M1 完成 ✅

| 項目 | 內容 |
|------|------|
| 里程碑 | M1（相機拍攝與影像匯入） |
| 新增依賴 | `heic-to` 1.6.7（內含 libheif 1.23.7 WASM） |
| 驗證 | `typecheck` ✅ ｜ `lint` ✅ ｜ `test` ✅（3 檔 / 18 測試）｜ `build` ✅ ｜ Electron E2E ✅（4 測試） |
| E2E 涵蓋 | 桌面殼層 + IPC、HEIC 匯入、EXIF 旋轉（1200×1800 → 1800×1200）、fake camera 拍攝 → 編輯器 |
| Bundle | Renderer 179 KB gzip、CSS 6.2 KB gzip；HEIC 解碼器獨立 chunk 774 KB gzip（僅匯入 HEIC 時載入） |

**決策與調整**

- 原生開啟對話框改為由 **Main 行程讀取檔案內容**，透過 IPC 傳回 `{ name, mimeType, data }`（sandbox 下 Renderer 無法直接讀取路徑）。
- HEIC 使用 `heic-to/csp` 入口：預設入口在 Worker 內使用 `new Function`，會被 CSP 阻擋。
- CSP 的 `script-src` 加入 `'wasm-unsafe-eval'`（WASM 必要）；其餘收緊工作維持在 M6。
- 匯入後一律走正規化管線：EXIF 轉正 → 最長邊 4096 → 重新編碼；HEIC 結果輸出為 PNG。
- E2E 相機測試使用 Chromium fake media device，不需實體相機。

**已知事項**

- **Windows／macOS 實機尚未驗證**（Gate 保留未勾選）；Linux 已通過 E2E，並以實體相機（1280×720）額外驗證拍攝流程。
- HEIC 解碼器的授權與專利條款仍待上線前確認（R5）。
- E2E fixture（`e2e/fixtures`）約 1.1MB（HEIC 範例 702KB、EXIF 範例 345KB）；若在意 repo 大小可改為測試前下載。
- 一般匯入會重新編碼影像（JPEG 0.95）；原檔 Blob 不另行保留，後續若需要「原始檔匯出」再調整。

### 2026-12-17 — M0 完成 ✅

| 項目 | 內容 |
|------|------|
| 里程碑 | M0（專案初始化） |
| 環境 | Node 22.24.0、npm 10.9.9（環境未安裝 pnpm，改用 npm） |
| 實際版本 | Electron 45.8、electron-vite 6.0、React 19.3、Vite 8.4、Tailwind CSS 4.3、TypeScript 6.0、Vitest 5.1 |
| 驗證 | `typecheck` ✅ ｜ `lint` ✅ ｜ `test` ✅（2 檔 / 5 測試）｜ `build` ✅ ｜ Electron E2E ✅ |
| Bundle | Renderer JS 176 KB gzip、CSS 5.8 KB gzip（符合 ≤ 300 KB 預算） |

**決策與調整**

- 套件管理器改用 **npm**（環境無 pnpm）；文件中的 `pnpm` 指令已同步改為 `npm`。
- React 18 → **React 19**、TypeScript 6、Tailwind CSS 4（採用當時最新穩定版）。
- Renderer 入口為專案根目錄 `index.html`；Electron 程式碼位於 `electron/main`、`electron/preload`，與 spec 結構一致。
- Vitest 設定檔命名為 `vitest.config.mts`，避免 Vite 原生 config loader 的 CJS/ESM 警告。
- E2E 需先 `npm run build`；Linux 無顯示器環境需以 `xvfb-run` 執行。

**已知事項**

- Electron 二進位首次下載不完整，本機已用官方 release zip 修復（`node_modules/electron/dist`）；此為環境問題，非專案設定。
- GitHub Actions workflow 已建立，但因專案尚未 push 到遠端，CI 尚未在 GitHub 實際跑過；本機已跑過等價檢查。
- CSP 目前保留開發模式所需的來源，已列為 M6 待辦。
