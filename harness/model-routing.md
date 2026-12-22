# 模型路由與輕重

角色 → 模型的對應。這是**起始值**，模型不固定，可依環境與實測調整；agent 定義檔的 `model` 欄位才是實際生效處。

## 輕重分級

對應 harness 架構圖的成本控制（Routine → Small → Medium → Large → Human）：

| 等級 | 對應 | 用途 | 建議 variant |
|---|---|---|---|
| 輕 | Routine／Small | 格式、i18n 字串、單一測試、資料整理 | `low`／`minimal` |
| 中 | Medium | 一般功能、驗證、審查 | `high` |
| 重 | Large | 架構、跨模組、疑難診斷 | `max`／`xhigh` |
| 人 | Human | 發布、簽章、授權、不可逆 | Human gate |

## 角色路由

| 角色 | 模型 | 輕重 | Variant | 備註 |
|---|---|---|---|---|
| Commander | 目前 session 的模型（建議 `opencode/subq-savant-1.4-free#high`） | 重 | 由 session 選擇 | 統籌、彙整、決策；primary 不經 frontmatter 路由 |
| planner | `opencode/nemotron-3.5-super-vl-free` | 重 | `high` | 大型推理模型 |
| verifier | `opencode/big-pickle` | 中 | — | 與 planner 不同家族，保持獨立 |
| executor | `opencode/deepseek-v4.1-flash-free` | 重 | `max` | 以程式實作為主 |
| reviewer | `opencode/muse-ember-1.1-free` | 重 | `xhigh` | **必須與 executor 不同模型** |

## 任務分級路由

| 任務類型 | 路由 |
|---|---|
| 錯字、格式、i18n 字串 | Commander 直接做，或 executor（輕） |
| 單一 feature／bug fix | planner（中）→ V1 → executor（中）→ V2 → reviewer（中） |
| 架構、跨模組重構、疑難 bug | 全員（重）＋ `diagnosing-bugs` skill |
| 發布、簽章、授權、刪資料 | Human gate |

## 目前可用模型（2026-12-22）

OpenCode provider（皆為免費模型）：

`deepseek-v4.1-flash-free`、`muse-ember-1.1-free`、`subq-savant-1.4-free`、`flint-v1.1-free`、`hy4-flash-free`、`iceman-free`、`nemotron-3.5-super-vl-free`、`mimo-v2.6-flash-free`、`nemotron-3.5-lightning-free`、`big-pickle`

Ollama（本機，僅作輕量／離線備援，不用於架構決策）：

`gemma3:270m`、`gemma4:e2b`、`gemma4:e4b`、`qwen2:latest`、`qwen2.5:1.5b`

## 注意事項

- 目前 OpenCode 模型皆免費；「輕重」影響的是**時間、context 與風險**，不是帳單。
- Commander 是 primary agent，模型由 session 決定；專案不固定預設模型，以免綁定特定環境。
- 輕重是任務屬性，不是角色屬性：同一個 executor 也能接到「輕」的任務。
- 審查者與實作者使用不同模型，是獨立驗證的一部分；不要為了省事把兩者設成同一個。
- 本機小模型只適合例行、可快速檢查的工作。

## 調整方式

1. 在 `.opencode/agents/<role>.md` 的 frontmatter 改 `model`。
2. 用 bake-off 選型：同一個小任務（跑 `typecheck`、修一個 lint 錯誤、寫一個測試）分別丟給候選模型，比較正確率與時間。
3. 調整後把結論記到 `roadmap.md` 的進度記錄。
