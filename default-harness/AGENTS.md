# <PROJECT_NAME> 專案指引

<TECH_STACK> 專案。

- 產品規格：[spec.md](./spec.md)
- 路線圖與狀態：[roadmap.md](./roadmap.md)
- Harness 流程：[harness/README.md](./harness/README.md)（單模型改用 [harness/nanoharness.md](./harness/nanoharness.md)）

## 開工前

1. 讀 `harness/README.md`（或 `harness/nanoharness.md`）。
2. 只讀相關的 spec 章節與 roadmap 里程碑，不要一次載入整份文件。
3. 確認這次要滿足的 FR／AC 編號，寫進計畫。

## 常用指令

| 指令 | 用途 |
|---|---|
| `<DEV_CMD>` | 開發模式 |
| `<TYPECHECK_CMD>` | 型別／靜態檢查 |
| `<LINT_CMD>` | Linter |
| `<TEST_CMD>` | 單元／元件測試 |
| `<VERIFY_CMD>` | 聚合驗證（typecheck → lint → test + coverage → build） |
| `<E2E_CMD>` | 端對端測試 |

## 架構不變量（不得違反）

- `<INVARIANT_1>`（例如：核心計算路徑單一來源，預覽與匯出不得分叉）
- `<INVARIANT_2>`（例如：權限／安全邊界、資料持久化相容性）
- `<INVARIANT_3>`（例如：隱私與外部網路請求限制）

## 核心工程與驗證規範

設計、重構、最佳化或修復本專案程式碼時，必須同時遵守以下四條規範：

1. **100x 效能紀律（100x Performance Discipline）**
   - 先量測再最佳化：先做 profiling 找出真正的瓶頸，不憑感覺微調。
   - 透過演算法降階、查表（LUT）、位元運算、跳過無效工作（no-op／髒區跳過）或資料配置最佳化消除逐筆／逐樣本開銷，同時遵守專案架構約束。
   - 每次最佳化都必須附上前後基準數據以及數值／輸出等價性驗證。

2. **刪掉一半的程式 不能壞（Delete Half the Code Without Breakage）**
   - 持續剪除死碼、多餘包裝、重複邏輯與臆測性抽象；優先使用簡潔、查表驅動、單一職責的實作。
   - 任何刪除或簡化都必須保留 `spec.md` 的全部契約，並通過 `<VERIFY_CMD>`（與相關 `<E2E_CMD>`）。

3. **Bug 轉為屬性測試（Bug-to-Property-Test）**
   - 每個 bug 修復都必須補上能捕捉「被破壞的一般性不變量」之屬性測試，而不只是單一寫死的回歸範例。
   - 使用確定性種子（seeded PRNG，不強迫引入額外依賴）在隨機／邊界輸入上測試：數值溢位／邊界 clamp、極端尺寸或空輸入、狀態機／Undo-Redo 轉移，以及不同路徑間的等價性。

4. **隱含不變量發掘與證明／證偽（Implicit Invariant Discovery & Proof/Falsification）**
   - 明確列出本次修改程式碼的所有隱含不變量（例如數值範圍、buffer 長度、狀態對稱性、併發與取消安全、向後相容、安全邊界）。
   - 對每條不變量，證明它在所有合法輸入與狀態下皆成立，或構造出具體反例加以證偽；修復缺口後，以屬性測試將其鎖定。

## Definition of Done

每個任務都走 `Plan → Execute → Observe → Verify → Recover`：

1. 有對應 FR／AC 與計畫。
2. 測試先紅後綠；實作與測試同一個 PR。
3. `<VERIFY_CMD>` 通過（涵蓋型別、lint、測試與建置）。
4. 動到 UI／系統邊界／關鍵路徑時，`<E2E_CMD>` 通過。
5. 證據是實際指令輸出，不是自述。
6. `roadmap.md` 進度記錄更新。

不得以弱化測試、跳過 Gate、或重跑到過的方式讓結果變綠。
