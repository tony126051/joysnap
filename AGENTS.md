# JoySnap 專案指引

Electron + React 19 + TypeScript 的跨平台桌面大頭貼編輯器。所有影像在本機處理（local-first）。

- 產品規格：[spec.md](./spec.md)
- 路線圖與狀態：[roadmap.md](./roadmap.md)
- Agent harness：[harness/README.md](./harness/README.md)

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

## Definition of Done

每個任務都走 `Plan → Execute → Observe → Verify → Recover`（見 `harness/README.md`）：

1. 有對應 FR／AC 與計畫。
2. 測試先紅後綠；實作與測試同一個 PR。
3. `npm run typecheck`、`npm run lint`、相關測試與覆蓋率通過。
4. 動到 UI／IPC／canvas 時，E2E 通過。
5. 證據是實際指令輸出，不是自述。
6. roadmap 進度記錄更新。

不得以弱化測試、跳過 Gate、或重跑到過的方式讓結果變綠。
