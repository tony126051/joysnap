# nanoharness：單模型工作模式

當環境只有一個模型時，microharness 的「不同模型獨立驗證」不可能成立。nanoharness 不假裝獨立，而是用**三頂帽子、三個 pass、不能跳過的 Gate**，讓同一個模型完成 Plan → Execute → Verify → Review。

- 適用：單一模型環境、單一 feature／bug、文件、小型重構。
- 不適用：安全審查、授權、發布／簽章／tag、需要真正第二意見的架構決策。這些走 microharness 或 Human gate。

## 不可妥協的規則

1. **一個 pass 只戴一頂帽子**：不邊做邊審；pass 之間停下來寫計畫或清單。
2. **沒有指令輸出的 PASS 一律視為 REJECT**。
3. **同一個 Gate 最多退回 2 次**；第 3 次停下，升級給 Human 並附診斷。
4. **不可逆操作**（tag／簽章／發布／授權／刪資料）一律 Human gate。
5. **V2 從 `git diff` 重新讀**，不依賴 Pass 2 留下的實作筆記。
6. **誠實標記**：`SELF-CHECK PASS (same model)` 不是 `verifier PASS`，也不是 `reviewer PASS`。
7. 一次一個任務；小 commit；TDD（先紅後綠）。
8. 不派 subagent：三頂帽子都在同一個 session 完成。

## Pass 1：Plan（planner 帽）

- 產出：目標與對應 FR／AC、要改的檔案清單、有順序的步驟與每步驗證指令、風險與回滾方式、明確的「不做」清單。
- **Gate V1（self-check）**：AC 可驗證、範圍明確、每步有驗證指令、不違反 `AGENTS.md` 不變量、無未授權不可逆操作。沒過修一次；第二次沒過問 Human。

## Pass 2：Execute（executor 帽）

- 先寫失敗測試（若適用），再做最小實作；保留每個指令的實際輸出。
- 遇到需要新依賴、憑證、實機硬體或產品決策 → 停下回報 `BLOCKED`。

## Pass 3：Check（verifier 帽 → reviewer 帽）

1. **Verify（V2 self-check）**：從 `git diff` 重讀變更；自己重跑 `<VERIFY_CMD>`（必要時加 `<E2E_CMD>`）；確認測試沒有弱化、AC 逐條有證據、文件已同步。
2. **Review（Standards ＋ Spec 兩軸）**：依 `AGENTS.md` 規範與對應 FR／AC 審查；findings 依 `blocker`／`major`／`minor` 排序，附 `file:line`。任何 blocker／major 回 Pass 2（最多 2 次）。

## 回報格式

```text
STATUS:  PASS | REJECT | BLOCKED
SUMMARY: 一句話
EVIDENCE: 跑過的指令與實際輸出（貼關鍵片段）
FINDINGS: 問題清單（若有，依嚴重度）
NEXT:    建議下一步
SELF-CHECK: 哪些 Gate 是同一模型的自檢，哪些還需要 Human／獨立模型
```
