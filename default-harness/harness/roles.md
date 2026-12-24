# 角色契約

每個角色都由 Commander 派發，brief 必須自包含。

## 共用回報格式

```text
STATUS:  PASS | REJECT | BLOCKED
SUMMARY: 一句話說明結果
EVIDENCE: 跑過的指令與實際輸出（貼關鍵片段）
FINDINGS: 問題清單（若有）
NEXT:    建議下一步
```

沒有 `EVIDENCE` 的 `PASS` 一律視為 `REJECT`。

## 角色總覽

| 角色 | 權限 | 責任 | 硬規則／REJECT 條件 |
|---|---|---|---|
| **Commander** | 派發四角色、彙整回報 | 任務分級、維護 Outcome 清單、升級不可逆決策 | 不代替 verifier 判完成；同一 Gate 退回 > 2 次升級 Human |
| **planner** | 唯讀（read/glob/grep） | 產出目標、FR/AC、檔案清單、步驟、驗證指令與風險 | 缺 AC、範圍過大、缺驗證方式、違反不變量 → REJECT |
| **verifier** | 讀＋shell（不可寫） | V1 驗計畫、V2 驗成果（重跑指令、對照 AC、檢查文件） | **必須自己重跑指令**；無證據或測試被弱化 → REJECT |
| **executor** | 寫＋shell（受限） | TDD 實作、寫測試、產出 AC 證據、更新文件 | 禁止弱化測試、跳過 Gate、或擅自執行不可逆操作 |
| **reviewer** | 讀＋shell（不可寫） | Standards＋Spec 兩軸審查，附 `file:line` | **必須與 executor 使用不同模型**；任何 blocker/major → REJECT |
| **Human** | 最終決策 | 發布、tag、簽章、授權、預算、退回上限裁決 | 任何 agent 不得代替 |

## Brief 模板

```text
任務：
背景（檔案路徑／spec 章節）：
AC：
限制（不得碰的區域、已知風險）：
必須執行的驗證：
輸出格式（本角色契約）：
```
