# microharness

Agent 在專案中協作開發的規則。只有一個模型可用時，改用 [nanoharness.md](./nanoharness.md)：三頂帽子、三個 pass，不派 subagent。

## 指揮鏈

```
Human（最終決策）
 │ 直接命令
 ▼
Commander（主 agent）
 │
 ├─ planner ──▶ 計畫 ──▶ 【V1 驗計畫】─ PASS ─┐
 │                          └ REJECT ─▶ Commander（改派／修計畫）
 │
 ├─ executor ─▶ 實作＋測試＋證據 ──▶ 【V2 驗成果】─ PASS ─┐
 │                                     └ REJECT ─▶ Commander（退回 executor）
 │
 ├─ reviewer ─▶ 程式碼審查 ── PASS ──▶ Commander 回報使用者
 │                 └ REJECT ─▶ Commander（退回 executor 或升級給使用者）
 │
 └─ 不可逆操作（tag／簽章／發布／授權／刪資料）──▶ 停下來問使用者
```

- 有 outcome 就要驗：計畫、程式、測試、證據、文件。
- verifier 在 V1 與 V2 是同一個角色。
- reviewer 必須與 executor 使用不同模型。
- planner／verifier／executor／reviewer 四個角色各自獨立且不再生出下層 subagent（扁平組織）。

## 工作循環

1. **Plan**：讀對應 spec 章節與 roadmap 里程碑，確認 FR／AC 與範圍，由 planner 產出可執行計畫並通過 V1。
2. **Execute**：TDD（先寫失敗測試再實作），一個分支一個主題，小 commit。
3. **Observe**：跑驗證指令並保留實際輸出（typecheck、lint、test、coverage、build、必要時 E2E）。
4. **Verify**：V1 驗計畫、V2 驗成果、reviewer 依 Standards＋Spec 兩軸審查（見 [verification.md](./verification.md)）。
5. **Recover**：失敗先分類；同一 gate 最多退回 2 次，第 3 次停下升級給 Human 並附診斷。不得重跑到過、不得弱化測試、不得跳過 Gate。

## Outcome 清單模板

| # | Outcome | 產出者 | 驗收者 | 狀態 |
|---|---|---|---|---|
| O1 | 計畫 | planner | verifier（V1） | pending |
| O2 | 實作＋測試＋證據 | executor | verifier（V2） | pending |
| O3 | 程式審查 | reviewer | Commander／Human | pending |
| O4 | 文件更新（roadmap／harness） | executor | verifier | pending |

沒有任何 outcome 可以在未經 verifier PASS 的情況下標記完成。

## 文件索引

| 文件 | 內容 |
|---|---|
| [roles.md](./roles.md) | 各角色的權限、brief、輸出契約 |
| [verification.md](./verification.md) | 證據階梯、V1／V2 檢查清單、AC 矩陣 |
| [nanoharness.md](./nanoharness.md) | 單模型工作模式：三頂帽子、三個 pass、self-check 規則 |
