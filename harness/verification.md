# 驗證與證據

## 原則

- **證據優先**：`PASS` 必須附實際指令輸出。
- **獨立**：verifier／reviewer 自己重跑，不採信 executor 的自述。
- **架構強制優先**：能用型別、測試、CI 檢查的，不要只寫在文件裡。
- **不造假**：不得弱化測試、跳過 Gate、或重跑到過。
- **全 outcome**：計畫、diff、測試、證據、文件，每一項都要有 verifier 的 PASS；Commander 只維護清單，不自行簽核。

## 證據階梯

| 層 | 內容 | 誰負責 |
|---|---|---|
| L0 | `typecheck`、`lint` | executor |
| L1 | 單元／元件測試＋覆蓋率 | executor → verifier |
| L2 | E2E（Playwright Electron）＋ axe | executor → verifier |
| L3 | 驗收（spec §13 AC、roadmap Gate） | verifier／reviewer |
| L4 | 三平台實機 | Human |
| L5 | 發布（tag、簽章） | Human |

## 指令、範圍與限制

| 指令 | Scope | Timeout | Retry |
|---|---|---|---|
| `npm run test` | 唯讀 | 2 分 | 不需 |
| `npm run test:coverage` | 唯讀，產 `coverage/` | 5 分 | 不需 |
| `npm run eval:mutations` | 暫時注入變異並自動還原（勿與 `dev`／`test:watch` 同時執行） | 每變異 1 分 | 不需 |
| `npm run build` | 寫 `out/` | 5 分 | 1 次 |
| `npm run test:e2e` | 需先 build；headless 用 `xvfb-run --auto-servernum` | 每測試 30 秒、全套約 10 分 | CI 1 次 |
| `JOYSNAP_ARW_FIXTURE=… npm run test:e2e` | 需外部 RAW 檔 | 同上 | 同上 |
| `npm run dist:*` | 寫 `release/` | 數分鐘 | 不重試，人工發起 |

聚合指令（已在 `package.json`）：

```bash
npm run verify   # typecheck && lint && test:coverage && build
```

CI 的 quality job 跑 `npm run verify`；e2e job 跑 `xvfb-run --auto-servernum npm run test:e2e`。

## V1：計畫檢查清單

- [ ] 對應 FR／AC 編號
- [ ] 範圍與檔案清單明確
- [ ] 每一步都有驗證指令
- [ ] 風險與回滾方式
- [ ] 不違反架構不變量（見 `AGENTS.md`）

## V2：成果檢查清單

- [ ] diff 符合 spec，且只動計畫內的範圍
- [ ] 新測試在沒有實作時會失敗（或說明為何不可）
- [ ] `typecheck`／`lint`／`test:coverage` 綠燈
- [ ] 動到 UI／IPC／canvas 時 E2E 綠燈
- [ ] 若有核心邏輯／測試重構，執行 `npm run eval:mutations`（確認測試集真的能抓到注入的錯誤）
- [ ] 沒有弱化測試、跳過 Gate、或重跑到過
- [ ] `roadmap.md` 進度記錄更新

## AC 矩陣（spec §13）

狀態以 `roadmap.md` 為準；這裡只追蹤「證據在哪」。

| AC | 內容 | 證據 | 狀態 |
|---|---|---|---|
| AC-1 | 拍攝／匯入 → 去背 → 換背景 → 透明 PNG | E2E | ✅（Linux；三平台見 AC-7） |
| AC-2 | 圓形預覽與方形／圓形輸出 | E2E 像素檢查 | ✅ |
| AC-3 | 全本機處理、無影像上傳 | 無後端；網路僅模型下載 | ✅ |
| AC-4 | 拒絕相機權限 → 改用匯入 | 單元測試 | ✅ |
| AC-5 | 去背 ≤ 15 秒（中階筆電）、進度可見、失敗可重試 | E2E 計時斷言（模型快取後） | ✅ ≤ 15 秒（T10；INT8 模型） |
| AC-6 | Renderer ≤ 300KB gzip、等效效能檢查 | `npm run perf:check`＋冷啟動 E2E | ✅ 262.39 KB gzip（≤ 300 KB）、DCL/FCP ≤ 2s |
| AC-7 | 三平台安裝檔可安裝並完成主流程 | release.yml＋實機 | 🔶 Linux ✅；Win／macOS 為無簽章實驗性建置 |
| AC-8 | Undo／Redo ≥ 20 步 | store 測試 | ✅ |
| AC-9 | zh-TW 與 en 文字完整 | E2E 切換 | ✅（現為四語） |
| AC-10 | axe 無 critical／serious；核心流程可全鍵盤 | axe／E2E | ✅ axe＋鍵盤流程 E2E（`e2e/app.spec.ts`） |
| AC-11 | 核心管線覆蓋率 ≥ 80%、CI 綠 | coverage | ✅ 本機；遠端 CI 待確認 |
| AC-12 | HEIC 匯入 → 編輯 → 匯出 | E2E fixture | ✅ |
| AC-13 | 原生存檔對話框；取消不報錯 | E2E | ✅ |

> FR-MSK-07（v1 後）證據對應 AC-8/9/10/11 及 E2E 像素檢查。
> T5 PureSignal 效能／記憶體：`npm run bench:puresignal -- --check`（`src/features/denoise/benchmark.ts`，2048² 五項預算）。
> T8 AI 去噪模型評估：`docs/ai-denoise-evaluation.md`；PureSignal 品質基線 `npm run eval:denoise`（MAE／PSNR／SSIM）。
> Test Oracle Eval：`npm run eval:mutations`（`scripts/eval-mutations.mjs`，注入核心管線變異並驗證測試集可全數擊殺）。
> T9 臉部構圖輔助：FR-CROP-08，`src/features/editor/faceComposition.ts`＋E2E `shows a local face composition guide`。
> T11 三平台實機清單：`docs/three-platform-manual-test.md`（實機仍待 Human，AC-7 未關）。
> T12 簽章與自動更新計畫：`docs/signing-auto-update-plan.md`（憑證／伺服器／tag 為 Human gate）。

## 里程碑 Gate

- M0–M5：完成，少數 Gate 未勾（三平台實機、去背效能、滑桿 FPS 等）。
- M6：部分完成（Linux 安裝檔已驗證；Windows／macOS 實機、簽章、自動更新、去背效能待完成）。
- 詳細勾選狀態見 `roadmap.md`。

## 已知缺口

- AC-7 Windows／macOS 實機驗證（目前列為無簽章實驗性建置）。
- 遠端 GitHub Actions 的 CI 是否實際跑過。

## 更新規則

- 每次任務完成後更新對應列。
- 新增自動化證據時，附上檔案路徑或指令。
- 狀態與 `roadmap.md` 衝突時，以 `roadmap.md` 為準並回頭修正本表。
