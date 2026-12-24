# JoySnap 專案指引

Electron + React 19 + TypeScript 的跨平台桌面大頭貼編輯器。所有影像在本機處理（local-first）。

- 產品規格：[spec.md](./spec.md)
- 路線圖與狀態：[roadmap.md](./roadmap.md)
- microharness：[harness/README.md](./harness/README.md)

## 開工前

1. 讀 `harness/README.md`（指揮鏈、工作循環、Gate）。
2. 只讀相關的 spec 章節與 roadmap 里程碑，不要一次載入整份文件。
3. 確認這次要滿足的 FR／AC 編號，寫進計畫。

## 常用指令

| 指令 | 用途 |
|---|---|
| `npm run dev` | 開發模式（Electron + Vite HMR） |
| `npm run typecheck` | TypeScript 檢查（node／e2e／renderer 三份 tsconfig） |
| `npm run lint` | ESLint |
| `npm run test` | Vitest 單元／元件測試 |
| `npm run test:coverage` | 測試＋覆蓋率（門檻 80%，範圍見 `vitest.config.mts`） |
| `npm run verify` | 聚合：typecheck → lint → test:coverage → build（CI 使用） |
| `npm run build` | 建置到 `out/` |
| `npm run test:e2e` | Playwright Electron E2E；**需先 build**，無顯示器時加 `xvfb-run --auto-servernum` |
| `npm run dist:linux` | 打包 Linux 到 `release/`（人工發起） |

E2E 的 RAW fixture 以環境變數提供：`JOYSNAP_ARW_FIXTURE=/path/to/file.ARW npm run test:e2e`。

## 架構不變量（不得違反）

- 預覽與匯出共用同一 render pipeline（`transform.ts`、`drawForeground`／`drawBackground`）；不得另寫一套。
- 遮罩以「白色 + alpha」PNG 表示；筆刷微調只改遮罩，不重跑去背模型。
- 去背模型只能透過 `segmentationClient`／`segmentation.worker.ts` 邊界使用。
- Preload 只暴露白名單 API；`contextIsolation: true`、`sandbox: true`、`nodeIntegration: false`；不載入遠端內容。
- i18n 以 `TranslationResources` 型別強制四語（zh-TW／zh-CN／en／ja）對齊。
- local-first：新增任何網路請求都要先改 spec 並通過隱私審查。
- 草稿 schema 升版（目前 v7）必須附遷移與舊草稿相容說明。

## 核心工程與驗證規範

設計、重構、最佳化或修復本專案程式碼時，必須同時遵守以下四條規範：

1. **實證效能最佳化（Evidence-Based Optimization）**
   - 動手前先做 profiling 找出真正的瓶頸（主執行緒／Worker CPU、記憶體配置、canvas／像素迴圈耗時），不憑感覺微調。
   - 透過演算法降階、查表（LUT）、位元運算、跳過無效工作（no-op／髒區跳過）或重用緩衝區（TypedArray）消除逐像素／逐樣本開銷，同時遵守架構約束（local-first、不新增未審查依賴、不破壞預覽／匯出一致）。
   - 每次最佳化都必須附上前後基準數據（例如 `npm run bench:puresignal`、E2E 計時或微基準）以及像素／數值等價性驗證（`imageRegression` 容差／bit-exact 比對）。

2. **無退化精簡原則（Zero-Regression Simplification）**
   - 持續移除死碼、多餘包裝、重複邏輯與過度抽象；優先使用簡潔、查表驅動、單一職責的實作。
   - 任何刪除或簡化都必須保留 `spec.md` 的全部契約，並通過 `npm run verify`（動到 UI／IPC／canvas 時加跑 `npm run test:e2e`）。

3. **從單例到通則的修復測試（Generalized Fix Verification）**
   - 每個 bug 修復都必須補上能捕捉「被破壞的一般性規律」之通則／屬性測試，而不只寫單一寫死的回歸範例。
   - 使用確定性種子（seeded PRNG，純 TypeScript 不新增外部依賴）在隨機／邊界輸入上測試：位元／通道截斷與 clamp（`0..255`）、正負號與極端尺寸（`1×1`、奇偶寬高、NaN／0 強度）、狀態機／Undo-Redo 轉移，以及預覽 vs 匯出／不同路徑間的等價性。

4. **顯性化邊界與狀態契約（Explicit Boundary & State Contracts）**
   - 明確列出本次修改程式碼的所有邊界與狀態契約（例如像素通道 `0..255` 飽和不溢位、RGBA buffer 長度 `width * height * 4`、Undo/Redo 狀態對稱性、Worker 生命週期與取消安全、草稿向後相容、IPC 白名單／sandbox 邊界、非同步／外部依賴失敗不靜默吞沒並提供明確錯誤狀態與可重試／降級路徑）。
   - 對每條契約，檢查是否在所有合法輸入與狀態下皆成立，或主動構造具體反例找出缺口；修復後以測試將其鎖定。

## Definition of Done

每個任務都走 `Plan → Execute → Observe → Verify → Recover`（見 `harness/README.md`）：

1. 有對應 FR／AC 與計畫。
2. 測試先紅後綠；實作與測試同一個 PR。
3. `npm run typecheck`、`npm run lint`、相關測試與覆蓋率通過。
4. 動到 UI／IPC／canvas 時，E2E 通過。
5. 證據是實際指令輸出，不是自述。
6. roadmap 進度記錄更新。

不得以弱化測試、跳過 Gate、或重跑到過的方式讓結果變綠。
