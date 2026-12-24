# 驗證與證據

## 原則

- **證據優先**：`PASS` 必須附實際指令輸出。
- **獨立**：verifier／reviewer 自己重跑，不採信 executor 的自述。
- **架構強制優先**：能用型別、測試、CI 檢查的，不要只寫在文件裡。
- **不造假**：不得弱化測試、跳過 Gate、或重跑到過。
- **全 outcome**：計畫、diff、測試、證據、文件，每一項都要有 verifier 的 PASS。

## 證據階梯

| 層 | 內容 | 誰負責 |
|---|---|---|
| L0 | 型別檢查、Linter | executor |
| L1 | 單元／元件測試＋覆蓋率 | executor → verifier |
| L2 | E2E／整合測試 | executor → verifier |
| L3 | 驗收（spec AC、roadmap Gate） | verifier／reviewer |
| L4 | 目標環境／實機驗證 | Human |
| L5 | 發布（tag、簽章） | Human |

## V1：計畫檢查清單

- [ ] 對應 FR／AC 編號
- [ ] 範圍與檔案清單明確
- [ ] 每一步都有驗證指令
- [ ] 風險與回滾方式
- [ ] 不違反 `AGENTS.md` 架構不變量

## V2：成果檢查清單

- [ ] diff 符合 spec，且只動計畫內的範圍
- [ ] 新測試在沒有實作時會失敗（或說明為何不可）
- [ ] `<VERIFY_CMD>` 綠燈
- [ ] 關鍵路徑變更時 `<E2E_CMD>` 綠燈
- [ ] 若有核心邏輯／測試重構，執行專案對應的 Test Oracle / Mutation Eval（確認測試集真的能抓到注入的錯誤）
- [ ] 沒有弱化測試、跳過 Gate、或重跑到過
- [ ] `roadmap.md` 進度記錄更新

## AC 矩陣模板

| AC | 內容 | 證據 | 狀態 |
|---|---|---|---|
| AC-1 | `<驗收條件>` | `<測試／指令>` | pending |
