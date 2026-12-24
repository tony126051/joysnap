# JoySnap — 大頭貼製作 App 產品規格書

- **版本**: v0.2 (Draft)
- **日期**: 2026-12-17
- **狀態**: 待確認
- **相關文件**: [roadmap.md](./roadmap.md)

---

## 1. 專案概述

JoySnap 是一個以 **TypeScript** 開發的跨平台桌面「大頭貼製作」應用程式，目標平台為 **Windows、macOS、Linux**。使用者可以透過相機拍攝或匯入既有照片（含 HEIC），在應用內完成裁切、去背、更換背景、基礎修圖與濾鏡，最後匯出適用於社群平台、履歷、公司識別等用途的大頭貼。

**核心價值主張**

1. **一鍵去背**：AI 自動分離人物與背景，並可手動微調。
2. **隱私優先 (Local-first)**：所有影像處理都在使用者裝置上完成，不上傳任何照片。
3. **快速出片**：從拍攝到匯出 ≤ 5 個步驟，內建常用平台尺寸。

> 本規格以桌面應用（Windows / macOS / Linux）為前提，瀏覽器版本不在本階段範圍。

---

## 2. 名詞定義

| 名詞                      | 說明                                                     |
| ------------------------- | -------------------------------------------------------- |
| 大頭貼 (Avatar)           | 以人物頭肩部為主體的方形／圓形個人照片                   |
| 去背 (Cutout / Matting)   | 將人物前景與背景分離，產生遮罩 (Mask)                    |
| 遮罩 (Mask)               | 灰階影像，白色 = 前景保留、黑色 = 背景移除               |
| 背景層 (Background Layer) | 去背後置於人物下方的圖層（透明、純色、漸層、模糊原圖等） |
| 安全區 (Safe Area)        | 圓形預覽遮罩內建議放置臉部與肩膀的範圍                   |
| 草稿 (Draft)              | 自動保存在本機 IndexedDB 的編輯狀態                      |
| 匯出 (Export)             | 將最終合成影像編碼為 PNG／JPEG／WebP 並存檔              |
| Renderer / Main           | Electron 的兩個行程：UI（Chromium）與原生能力（Node.js） |

---

## 3. 目標與非目標

### 3.1 目標 (Goals)

- 在桌面應用中完成「拍攝／匯入 → 編輯 → 匯出」全流程。
- 提供好用的去背與背景更換，結果可直接用於社群與履歷。
- 全程本機處理，零影像上傳。
- 在 Windows、macOS、Linux 上提供一致的操作體驗。
- 支援 HEIC／HEIF（iPhone 常見格式）與 RAW（ARW／CR2／NEF／DNG 等）匯入。

### 3.2 非目標 (Non-goals，v1 不做)

- 專業相館級人像修圖（如精細皮膚瑕疵修補、牙齒美白）。
- 多人合照的個別去背。
- 印刷級色彩管理（CMYK、ICC profile）。
- 帳號系統、雲端同步（如未來提供須為 opt-in，見 Backlog）。
- AI 生成人像或換臉。
- 正式證件照的嚴格合規審核（僅提供常見尺寸範本）。
- 手機原生 App（Android／iOS）。

---

## 4. 目標使用者與情境

| 使用者       | 情境                      | 關鍵需求                   |
| ------------ | ------------------------- | -------------------------- |
| 求職者       | 製作履歷／LinkedIn 大頭貼 | 乾淨背景、專業感、常見尺寸 |
| 一般使用者   | 社群平台頭貼              | 快速、有趣、可換背景色     |
| 學生／新鮮人 | 畢業照、識別照            | 免費、免註冊               |
| 小型團隊     | 統一風格的公司識別照      | 一致背景與裁切比例         |

**主要使用裝置**：Windows、macOS、Linux 桌機與筆電（內建或外接相機）。三個平台皆為第一優先，功能需一致。

---

## 5. 使用者流程

### 5.1 主流程 (Happy Path)

```
開啟 JoySnap
  └─ 首頁：選擇「使用相機拍攝」或「匯入照片」
       ├─ 相機：請求權限 → 即時預覽 → (倒數) → 拍攝 → 確認 / 重拍
       └─ 匯入：系統開啟檔案對話框 / 拖放 / 貼上 → 驗證與正規化
  └─ 編輯器
       ├─ 裁切與位置調整（縮放 / 平移 / 旋轉 / 翻轉）
       ├─ 去背（一鍵）→ 筆刷微調（選用）
       ├─ 背景更換（透明 / 純色 / 漸層 / 模糊原背景 / 自訂圖）
       ├─ 修圖與濾鏡（亮度、對比、飽和度、色溫、柔化…）
       └─ 匯出（尺寸範本、格式、品質）→ 原生「另存新檔」對話框
```

### 5.2 替代與邊界流程

- **拒絕相機權限**：顯示說明與「改用匯入照片」按鈕。
- **沒有相機**：直接顯示匯入入口。
- **模型載入失敗**：顯示重試；其他編輯功能仍可使用。
- **HEIC 解碼失敗**：提示檔案可能損毀或不受支援，允許改選其他照片。
- **中途關閉**：草稿會自動保存在本機，下次開啟可選擇繼續。

---

## 6. 功能需求

優先級採用 MoSCoW：**M** = Must (v1)、**S** = Should、**C** = Could。

### 6.1 影像來源 (SRC)

| ID        | 需求                                                                                                  | 優先級 |
| --------- | ----------------------------------------------------------------------------------------------------- | ------ |
| FR-SRC-01 | 支援以 `getUserMedia` 取得相機影像並拍攝照片                                                          | M      |
| FR-SRC-02 | 支援匯入 JPG／PNG／WebP 檔案                                                                          | M      |
| FR-SRC-03 | 支援拖放檔案到編輯區                                                                                  | S      |
| FR-SRC-04 | 支援從剪貼簿貼上圖片                                                                                  | C      |
| FR-SRC-05 | 支援 HEIC／HEIF 匯入（含 iPhone 拍攝照片），解碼失敗時有明確錯誤                                      | M      |
| FR-SRC-06 | 依 EXIF Orientation 正確轉正照片（JPEG 等以 `createImageBitmap`；HEIC 依 libheif 的 irot／imir 轉換） | M      |
| FR-SRC-07 | 匯入時將影像正規化（最長邊上限 4096px），避免記憶體問題                                               | M      |
| FR-SRC-08 | 透過系統「開啟檔案」選單／對話框匯入                                                                  | S      |
| FR-SRC-09 | 支援 RAW 匯入（ARW／CR2／NEF／DNG／RAF／RW2／ORF），解碼為 sRGB                                              | S      |

### 6.2 拍攝體驗 (CAM)

| ID        | 需求                                           | 優先級 |
| --------- | ---------------------------------------------- | ------ |
| FR-CAM-01 | 顯示即時預覽，預設鏡像（符合自拍直覺），可切換；拍攝結果同步鏡像 | M      |
| FR-CAM-02 | 可切換前／後鏡頭與其他視訊裝置                 | S      |
| FR-CAM-03 | 倒數計時（關閉 / 3 秒 / 5 秒）                 | M      |
| FR-CAM-04 | 拍攝後可「使用這張 / 重拍」                    | M      |
| FR-CAM-05 | 顯示臉部安全區與三分線輔助框                   | M      |
| FR-CAM-06 | 連拍 3 張供挑選                                | C      |
| FR-CAM-07 | 離開頁面時正確釋放 MediaStream                 | M      |

### 6.3 裁切與變形 (CROP)

| ID         | 需求                                  | 優先級 |
| ---------- | ------------------------------------- | ------ |
| FR-CROP-01 | 支援比例：1:1（預設）、4:5、3:4、16:9 | M      |
| FR-CROP-02 | 支援縮放、平移影像                    | M      |
| FR-CROP-03 | 支援水平翻轉、垂直翻轉                | M      |
| FR-CROP-04 | 支援 90° 旋轉與細部旋轉（±45°）       | S      |
| FR-CROP-05 | 圓形遮罩預覽與方形預覽切換            | M      |
| FR-CROP-06 | 顯示三分線格線                        | C      |
| FR-CROP-07 | 重設裁切狀態                          | M      |
| FR-CROP-08 | 臉部偵測輔助構圖：純本機膚色連通區啟發式顯示臉部候選框、比例與置中提示（可開關、僅預覽）；MediaPipe 等模型方案列為未來 Human gate | S |

### 6.4 去背與背景 (BG)

| ID       | 需求                                                                  | 優先級 |
| -------- | --------------------------------------------------------------------- | ------ |
| FR-BG-01 | 一鍵 AI 去背，於 Web Worker 執行並顯示進度                            | M      |
| FR-BG-02 | 去背結果邊緣羽化（Feather）可調                                       | M      |
| FR-BG-03 | 背景模式：透明、純色（色票 + 自訂）、漸層、模糊原背景                 | M      |
| FR-BG-04 | 可匯入自訂背景圖片                                                    | S      |
| FR-BG-05 | 筆刷微調：前景筆刷（還原）／背景筆刷（移除），可調筆刷大小與硬度      | S      |
| FR-BG-06 | 邊緣修整（Edge Shift ±）                                              | C      |
| FR-BG-07 | 比較模式：按住 Space 顯示原始照片（含去背前）；去背開關可快速前後對比 | S      |
| FR-BG-08 | 切換去背開關（可回到原背景）                                          | M      |
| FR-BG-09 | 背景圖庫：內建 ≥8 種以 Canvas 程序化繪製的背景樣式（Canvas 生成，無外部素材／無網路），可在背景模式選用 | M      |

### 6.5 修圖與濾鏡 (ADJ)

| ID        | 需求                                                | 優先級 |
| --------- | --------------------------------------------------- | ------ |
| FR-ADJ-01 | 亮度、對比、飽和度、色溫滑桿（-100 ~ +100，可重設） | M      |
| FR-ADJ-10 | 色調與存在感：曝光、亮部、陰影、白色、黑色、自然飽和度、清晰度、去朦朧、紋理 | S      |
| FR-ADJ-11 | 降噪（亮度／色彩）、銳利化遮罩 | S      |
| FR-ADJ-12 | 直方圖（來源影像亮度分布） | C      |
| FR-ADJ-13 | 曲線（RGB／單通道，可拖曳控制點） | S      |
| FR-ADJ-14 | HSL 8 色（色相／飽和度／亮度） | S      |
| FR-ADJ-15 | 顏色分級（陰影／中間調／亮部） | S      |
| FR-ADJ-02 | 銳化（Sharpen）                                     | S      |
| FR-ADJ-03 | 柔化／磨皮（Soft Focus）                            | S      |
| FR-ADJ-04 | 內建濾鏡預設集：原圖、明亮、柔和、暖色、冷色、黑白、漫畫、線稿、網點、復古、像素化、故障、浮雕、霓虹、油畫、水彩 | M      |
| FR-ADJ-05 | 一鍵自動增強（依直方圖調整）                        | C      |
| FR-ADJ-06 | 按住比較原始照片                                    | M      |
| FR-ADJ-07 | 漫畫化：色彩量化 + 邊緣描線，強度可調                | S      |
| FR-ADJ-08 | 線條化：Sobel 邊緣轉為白底黑線，強度可調             | S      |
| FR-ADJ-09 | 延伸特效：網點、復古底片、像素化、故障藝術、浮雕、霓虹、油畫、水彩（強度可調） | S      |
| FR-ADJ-16 | 一鍵自動白平衡：從縮圖以 gray-world/白點估算溫度與品紅–綠偏色，寫入 store（temperature + tint），一次 undo 步驟 | M      |
| FR-ADJ-17 | 膚色校正滑桿 skinTone (0..100)，僅對偵測為膚色像素作用，強度可調，0 為 no-op | S      |

### 6.6 匯出 (EXP)

| ID        | 需求                                                                                     | 優先級 |
| --------- | ---------------------------------------------------------------------------------------- | ------ |
| FR-EXP-01 | 支援 PNG（含透明背景）                                                                   | M      |
| FR-EXP-02 | 支援 JPEG（可調品質 0.5–1.0）                                                            | M      |
| FR-EXP-03 | 支援 WebP                                                                                | S      |
| FR-EXP-04 | 尺寸範本：社群通用 800×800、履歷／LinkedIn 400×400、高解析 2048×2048、兩吋證件照 413×531 | M      |
| FR-EXP-05 | 自訂輸出尺寸（64–4096px）                                                                | S      |
| FR-EXP-06 | 圓形輸出選項（透明 PNG；以短邊為直徑置中，非正方形尺寸會有透明邊）                       | S      |
| FR-EXP-07 | 即時預估檔案大小，超過平台限制時提示                                                     | C      |
| FR-EXP-08 | 檔名自動產生（含日期）                                                                   | S      |
| FR-EXP-09 | 匯出時使用系統原生「另存新檔」對話框（Electron IPC）                                     | M      |
| FR-EXP-10 | 批次匯出多種尺寸到指定資料夾（沿用目前格式與品質）                                       | S      |

### 6.7 歷史、草稿與設定 (SYS)

| ID        | 需求                                                               | 優先級 |
| --------- | ------------------------------------------------------------------ | ------ |
| FR-SYS-01 | Undo / Redo（至少 20 步）                                          | M      |
| FR-SYS-02 | 自動保存草稿到 IndexedDB，重開可續用                               | S      |
| FR-SYS-03 | 可清除本機草稿資料                                                 | M      |
| FR-SYS-04 | 鍵盤快捷鍵：Undo、Redo、匯出、比較                                 | S      |
| FR-SYS-05 | 可調整視窗大小的自適應版面（窄窗單欄、寬窗雙欄）                   | M      |
| FR-SYS-06 | 語言：zh-TW（預設）、zh-CN、en、ja                                 | S      |
| FR-SYS-07 | 無障礙：所有控件可鍵盤操作、ARIA 標籤、處理狀態以 live region 播報 | M      |
| FR-SYS-08 | 首次使用引導（3 步驟提示）                                         | C      |
| FR-SYS-09 | 多草稿管理：列出、開啟、刪除本機草稿                               | S      |

### 6.8 PureSignal（專業降噪）

| ID       | 需求                                             | 優先級 |
| -------- | ------------------------------------------------ | ------ |
| FR-DEN-01 | 獨立分頁，含亮度／色彩降噪滑桿                   | S      |
| FR-DEN-02 | 輕度／中度／強度預設與關閉                       | S      |
| FR-DEN-03 | RAW 解碼降噪（LibRaw FBDD，可選關／輕／強）；AI 去噪為未來項目 | S      |
| FR-DEN-04 | 多尺度降噪（à trous 小波軟閾值） | S      |

### 6.9 局部遮罩 (MSK)

| ID       | 需求                                      | 優先級 |
| -------- | ----------------------------------------- | ------ |
| FR-MSK-01 | 線性與徑向漸層遮罩，可反轉               | S      |
| FR-MSK-02 | 每個遮罩獨立曝光／對比／飽和度／色溫     | S      |
| FR-MSK-03 | 遮罩納入 Undo 歷史與草稿                 | M      |
| FR-MSK-04 | 主體遮罩（以去背結果的 alpha）           | S      |
| FR-MSK-05 | 在畫布上直接拖曳遮罩位置                 | S      |
| FR-MSK-06 | 筆刷遮罩：在畫布上塗抹／擦除             | S      |
| FR-MSK-07 | 紅眼去除（可選區域＋還原）               | S      |

---

## 7. 非功能需求

| 類別         | 需求                                                                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **效能**     | 冷啟動 ≤ 5 秒（中階機器）；首次載入 Renderer JS ≤ 300 KB gzip（不含去背模型與 HEIC 解碼器，兩者皆 lazy load）；互動預覽維持 60fps（中階筆電）；去背 ≤ 15 秒（中階筆電）並顯示進度；匯出 2048px ≤ 3 秒 |
| **隱私**     | 不將任何影像或遮罩上傳；關閉非必要的網路請求與遙測；不引入追蹤 cookie                                                                                                                                 |
| **相容性**   | Windows 10+、macOS 12+、Linux（Ubuntu 22.04+ 等主流發行版）；三平台功能一致                                                                                                                           |
| **可用性**   | 核心流程成功率高；所有長時間操作均有進度或 loading 狀態；錯誤訊息含下一步行動                                                                                                                         |
| **可維護性** | TypeScript `strict`；ESLint + Prettier；核心影像管線有單元測試；CI 通過型別檢查、Lint、測試、建置                                                                                                     |
| **可靠性**   | 相機／模型／記憶體失敗時不得造成白畫面；編輯狀態不得因單一功能失敗而遺失                                                                                                                              |
| **無障礙**   | WCAG 2.1 AA 為目標；axe 掃描無 critical/serious 問題                                                                                                                                                  |

---

## 8. 技術架構

### 8.1 技術選型（建議）

| 層面       | 選擇                                                         | 理由                                                                                     |
| ---------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| 語言       | TypeScript（strict）                                         | 專案要求；Main / Preload / Renderer 全數使用 TS                                          |
| 桌面殼層   | Electron（electron-vite）                                    | 純 TypeScript 技術鏈；Chromium 提供一致的 WebRTC 相機、Canvas 與 ONNX 行為，跨三平台一致 |
| 建置       | Vite（electron-vite）                                        | Renderer 與 Main 分開打包、HMR 快速                                                      |
| UI         | React 19 + Tailwind CSS + shadcn/ui (Radix)                  | 生態成熟、無障礙基礎佳                                                                   |
| 編輯畫布   | Konva.js（react-konva）                                      | 圖層、變形、遮罩等互動成熟                                                               |
| 狀態管理   | Zustand + zundo                                              | 輕量、易做 undo/redo                                                                     |
| 去背       | `@imgly/background-removal`（ONNX Runtime Web）於 Web Worker | 純前端、TypeScript API、模型可快取；授權 AGPL-3.0，商用需評估                            |
| HEIC 解碼  | libheif WASM（`heic-to`，使用 CSP-safe 入口）                | 跨平台一致，不依賴系統原生解碼器                                                         |
| 色彩調整   | Canvas 2D `ctx.filter`（預覽與匯出共用管線）                 | 零額外依賴、一致性高                                                                     |
| 銳化／柔化 | WebGL shader（後續階段）                                     | 效能佳                                                                                   |
| 本機儲存   | IndexedDB（`idb`）                                           | 草稿與模型快取                                                                           |
| i18n       | react-i18next                                                | zh-TW / en                                                                               |
| 測試       | Vitest + Testing Library + Playwright（支援 Electron）       | 單元／整合／E2E                                                                          |
| 打包發布   | electron-builder                                             | Windows (NSIS)、macOS (DMG)、Linux (AppImage/deb)                                        |
| 部署       | 桌面安裝檔（GitHub Releases 或官方網站）                     | 無後端需求；可選 auto-update                                                             |

> 去背替代方案：MediaPipe Image Segmenter（selfie）較快但僅限人像；Transformers.js + RMBG-1.4 品質較好但模型較大。v1 以 `@imgly/background-removal` 為預設，並封裝在 `segmentationClient`／worker 邊界，日後可替換模型。

### 8.2 模組劃分

```
electron/
  main/           # 視窗、選單、原生檔案對話框、單一實例、更新
  preload/        # 安全 IPC bridge（contextIsolation: true, nodeIntegration: false）
src/
  app/            # 路由、版面、Provider
  features/
    capture/      # 相機、倒數、裝置切換、拍攝
    import/       # 檔案 / 拖放 / 貼上、HEIC 解碼、EXIF 正規化
    editor/       # 畫布、圖層、手勢、歷史
    cutout/       # 去背 worker、遮罩、筆刷、邊緣
    background/   # 背景模式與渲染
    adjustments/  # 濾鏡、滑桿、預設集
    masks/        # 局部遮罩（線性／徑向／主體／筆刷）
    denoise/      # PureSignal 降噪
    export/       # 尺寸範本、編碼、原生存檔、批次匯出
    drafts/       # IndexedDB 多草稿管理
  components/     # 通用 UI
  stores/         # Zustand slices
  lib/            # 影像工具（canvas、blob、顏色）
  workers/        # segmentation.worker.ts
  i18n/           # zh-TW／zh-CN／en／ja
  types/
```

**Electron 安全準則**：`contextIsolation: true`、`sandbox: true`、`nodeIntegration: false`；Preload 僅暴露白名單 API（`openImageDialog`、`saveImageDialog`、`getVersion`）；不載入遠端內容。

**Cross-origin isolation**：Renderer 以自訂 `app://` protocol 載入，回應加上 `Cross-Origin-Opener-Policy: same-origin` 與 `Cross-Origin-Embedder-Policy: credentialless`，讓 WASM 可使用 SharedArrayBuffer／多執行緒（去背加速）；開發模式由 Vite dev server 提供相同標頭。

### 8.3 資料流

```
相機/檔案（含 HEIC 解碼）→ 正規化 (ImageBitmap)
   → EditorState (Zustand, 可 undo)
   → 預覽渲染：Konva Stage（背景層 + 去背人物層 + 調整）
   → 匯出：離屏 Canvas 依相同管線重繪 → Blob → IPC 原生存檔對話框 → 寫入檔案
去背：source ImageData → Worker（ONNX）→ Mask → EditorState
```

**原則**：預覽與匯出共用同一套 render pipeline，避免「預覽好看、匯出差異」。

### 8.4 關鍵技術決策

1. **桌面優先、無後端**：符合隱私與成本需求；安裝檔即完整應用。
2. **Electron 而非 Tauri**：Tauri 的 WebView 在 Linux（WebKitGTK）與各平台的相機支援不一致，Electron 內建 Chromium 可保證 `getUserMedia`、Canvas、WebGL 行為三平台一致；且整條技術鏈皆為 TypeScript。
3. **Web Worker 執行去背**：避免阻塞 UI。
4. **遮罩獨立於影像儲存**：筆刷微調只改遮罩，不需重跑模型。
5. **狀態快照**：undo/redo 以可序列化快照為主（zundo，上限 20 步）；遮罩以 PNG data URL 快照納入歷史，換取一致的還原行為，代價是記憶體。
6. **HEIC 在 Renderer 以 WASM 解碼**：避免依賴平台原生解碼器與 `sharp` 的 libheif 編譯差異；授權與專利條款需在上線前確認。

---

## 9. 資料模型與狀態

```ts
type SourceOrigin = 'camera' | 'upload'

interface SourceImage {
  id: string
  origin: SourceOrigin
  mimeType: string // 正規化後：image/jpeg | image/png | image/webp
  blob: Blob
  bitmap: ImageBitmap // 執行期使用，不進歷史紀錄
  width: number
  height: number
  createdAt: number
}

interface CropState {
  aspect: '1:1' | '4:5' | '3:4' | '16:9'
  scale: number
  offsetX: number
  offsetY: number
  rotation: number // -45 ~ 45
  quarterTurns: 0 | 1 | 2 | 3
  flipH: boolean
  flipV: boolean
  maskShape: 'square' | 'circle'
}

type BackgroundMode = 'original' | 'transparent' | 'solid' | 'gradient' | 'blur' | 'image'

interface BackgroundState {
  mode: BackgroundMode
  color: string // solid
  gradient: { from: string; to: string; angle: number }
  imageBlob?: Blob // 自訂背景
  blurAmount: number // blur 模式
}

interface CutoutState {
  enabled: boolean
  status: 'idle' | 'loading' | 'ready' | 'error'
  maskBlob?: Blob // 去背遮罩（灰階 PNG）
  feather: number // 0 ~ 50
  edgeShift: number // -20 ~ 20
}

interface Adjustments {
  brightness: number // -100 ~ 100
  contrast: number
  saturation: number
  temperature: number
  sharpen: number // 0 ~ 100
  smooth: number // 0 ~ 100
}

interface EditorState {
  version: 1
  source?: SourceImage
  crop: CropState
  background: BackgroundState
  cutout: CutoutState
  adjustments: Adjustments
  filterId: string | null
  export: {
    presetId: string
    width: number
    height: number
    format: 'png' | 'jpeg' | 'webp'
    quality: number
    circular: boolean
  }
}

interface ExportPreset {
  id: string
  label: string
  width: number
  height: number
  format: 'png' | 'jpeg' | 'webp'
  note?: string
}
```

**實作對照（現況）**

| Spec 概念                   | 實作                                                                                                       |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `SourceImage`               | `LoadedImage`（`name`、`mimeType`、`blob`、`bitmap`、`width`、`height`）；不含 `id`／`origin`／`createdAt` |
| `CutoutState.maskBlob`      | 遮罩獨立為 `mask: MaskSnapshot`（`dataUrl`、`width`、`height`），以「白色 + alpha」PNG 表示                |
| `BackgroundState.gradient`  | 攤平為 `gradientFrom`／`gradientTo`／`gradientAngle`                                                       |
| `BackgroundState.imageBlob` | 背景圖獨立為 `backgroundImage: ImageBitmap`（不進 undo 歷史）                                              |
| `EditorState.version`       | 以草稿的 `DraftRecord.version` 取代                                                                        |
| `EditorState.export`        | 命名為 `exportSettings: ExportSettings`                                                                    |
| Undo 歷史                   | zundo，追蹤 `crop`、`mask`、`adjustments`、`filterId`、`cutout`、`background`（上限 20 步）                |

**儲存**

- `localStorage`：介面語言、主題偏好。「最近使用尺寸／倒數秒數」尚未持久化。
- `IndexedDB`（`idb`）：草稿（原圖 Blob、遮罩 data URL、背景圖 data URL、編輯狀態），含 schema 版本。
- 去背模型與 WASM：由 `@imgly/background-removal` 以 Cache API 快取（約 120MB）。
- 不保存影像到任何伺服器。

---

## 10. 錯誤處理與邊界情境

| 情境               | 偵測                        | 處理                                         |
| ------------------ | --------------------------- | -------------------------------------------- |
| 相機權限被拒       | `NotAllowedError`           | 說明原因 + 改用匯入                          |
| 相機被其他程式占用 | `NotReadableError`          | 提示關閉其他 App + 重試                      |
| 無可用相機裝置     | 裝置列舉為空                | 隱藏相機入口，僅顯示匯入                     |
| 檔案格式不支援     | MIME / 副檔名               | 錯誤提示，列出支援格式                       |
| HEIC 解碼失敗      | 解碼器例外                  | 提示檔案可能損毀或不受支援，允許改選其他照片 |
| 檔案過大（> 25MB；RAW 150MB） | size 檢查                   | 拒絕並建議壓縮                               |
| 影像解析度過大     | 最長邊 > 4096               | 匯入時等比縮圖                               |
| 去背模型下載失敗   | fetch / worker error        | 重試按鈕；其他功能不受影響                   |
| 去背 worker 崩潰   | worker onerror              | 重試一次，仍失敗則停用並提示                 |
| 記憶體不足         | 例外 / 白畫面守衛           | 降低處理尺寸重試                             |
| 匯出失敗           | toBlob 回傳 null / 寫檔錯誤 | 顯示錯誤並保留編輯狀態                       |
| 原生存檔對話框取消 | IPC 回傳 cancelled          | 靜默返回，不顯示錯誤                         |

---

## 11. 隱私與安全

- 影像處理全在本機；v1 不架設任何接收影像的 API。
- Electron：`contextIsolation: true`、`sandbox: true`、`nodeIntegration: false`，Preload 只暴露白名單 API；不載入遠端內容。
- 關閉非必要網路請求與遙測；若接入分析工具，僅記錄匿名事件（如「匯出成功」），不含影像內容，且提供說明。
- 草稿只存在使用者裝置；提供「清除本機資料」。
- 不需註冊與登入，無個資收集。

---

## 12. 測試策略

| 層級     | 範圍                                                                                     | 工具                        |
| -------- | ---------------------------------------------------------------------------------------- | --------------------------- |
| 單元測試 | 裁切座標換算、匯出尺寸、色彩調整參數、遮罩合成、HEIC 轉檔流程（mock）、檔名產生          | Vitest                      |
| 元件測試 | 滑桿、匯入驗證、錯誤訊息、i18n                                                           | Testing Library             |
| 影像回歸 | 固定輸入 → 輸出像素比對（容差）                                                          | Vitest + pixelmatch         |
| E2E      | 匯入 → 裁切 → 去背（mock 模型）→ 匯出；相機以 fake device 模擬；Electron 啟動與 IPC 存檔 | Playwright（支援 Electron） |
| 無障礙   | 自動掃描關鍵頁面                                                                         | axe-core                    |
| 手動     | Windows / macOS / Linux 實機與相機                                                       | 檢查清單                    |

---

## 13. 驗收標準 (v1.0)

- [ ] AC-1：在 Windows／macOS／Linux 任一平台可從拍攝／匯入開始，完成去背、換背景、匯出透明 PNG。
- [ ] AC-2：可用圓形預覽裁切，並輸出對應方形／圓形檔案。
- [ ] AC-3：所有處理皆在本機完成（以 DevTools Network 驗證無影像上傳）。
- [ ] AC-4：拒絕相機權限時可順利改用匯入，不中斷流程。
- [ ] AC-5：去背在中階筆電上 15 秒內完成且進度可見；失敗時可重試。
- [ ] AC-6：首次載入 Renderer JS ≤ 300KB gzip（不含模型）；Lighthouse 等效檢查通過。
- [ ] AC-7：Windows、macOS、Linux 三平台的安裝檔皆可安裝並完成主要流程。
- [ ] AC-8：Undo／Redo 正常，至少 20 步。
- [ ] AC-9：zh-TW 與 en 介面文字完整，無遺漏 key。
- [ ] AC-10：axe 掃描無 critical／serious 問題；核心流程可全鍵盤完成。
- [ ] AC-11：核心影像管線單元測試覆蓋率 ≥ 80%，CI 全綠。
- [ ] AC-12：可匯入 iPhone 拍攝的 HEIC 照片，完成編輯並匯出。
- [ ] AC-13：匯出時使用原生存檔對話框，取消不會產生錯誤。

---

## 14. 里程碑

詳細任務拆解與勾選清單見 [roadmap.md](./roadmap.md)。概要：

| 里程碑 | 內容                                 |
| ------ | ------------------------------------ |
| M0     | 專案初始化（Electron）、CI、設計基礎 |
| M1     | 相機拍攝、匯入（含 HEIC）            |
| M2     | 裁切、變形、匯出 MVP                 |
| M3     | 去背與背景更換                       |
| M4     | 修圖、濾鏡、比較模式                 |
| M5     | 尺寸範本、UX 打磨、無障礙、i18n      |
| M6     | 三平台打包、效能、測試、發布         |

---

## 15. 風險與未決問題

| 風險                                            | 影響         | 對策                                                                                                |
| ----------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------- |
| 去背模型檔較大，首次載入慢                      | 使用者流失   | 模型 lazy load、快取、顯示進度、可先使用其他功能                                                    |
| ONNX / WebGL 在部分 GPU 或 Linux 驅動上表現不一 | 相容性       | 三平台早期實測，必要時降級至 WASM                                                                   |
| 大型照片佔用記憶體（尤其低階 Linux 機器）       | 崩潰         | 匯入時縮圖上限、逐步釋放 ImageBitmap                                                                |
| HEIC 解碼授權與專利                             | 法務風險     | 選用開源 WASM 解碼器並盤點授權；必要時改為系統原生解碼                                              |
| HEIC 內嵌方向資訊                               | 匯入方向錯誤 | 以實機 iPhone 照片驗證；必要時解析 container 的 irot／imir                                          |
| 「磨皮」效果生硬                                | 品質感       | v1 僅提供柔化混合，重度美顏列入 Backlog                                                             |
| 模型授權（商用）                                | 上線法務     | 去背套件 `@imgly/background-removal` 為 AGPL-3.0；商用發布前評估商業授權或遵循 AGPL，必要時更換模型 |
| Electron 安裝檔較大（~100MB）                   | 下載體驗     | 可接受；未來評估 Tauri 或精簡資源                                                                   |

**未決問題**

1. 是否需要英文以外的介面語言？
2. 發布管道：GitHub Releases 或官網？
3. 是否需要程式碼簽章（Windows／macOS）與自動更新？
