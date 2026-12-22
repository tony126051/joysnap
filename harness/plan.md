# microharness 討論紀錄與計畫

- 日期：2026-12-22
- 狀態：P1–P4 完成（2026-12-22；verifier／reviewer 均 PASS）；bake-off 留為可選
- 專案：JoySnap（Electron + React + TypeScript，`funthumbnail`）
- 討論素材：Q2「如何建立 Harness」架構圖

## 背景

架構圖把 AI harness 分成幾層：

- Workflow 管狀態、Agent 管推理、Tools 管執行、Verifier 管證據
- Plan → Execute → Observe → Verify → Recover
- Context Management / Memory / Skills → Planner / Executor / Reviewer → Tool Registry / Gateway → Git / CI/CD / DB / API / Cloud
- 三個必答問題：完成怎麼驗、權限怎麼管、成本怎麼控
- Prompt controls behavior; Architecture controls capability

## 結論：套用在「AI 協作開發流程」

JoySnap 是桌面影像編輯器，不是 agent 產品（`src` 內沒有 LLM／agent 程式碼），因此 harness 套用在「agent 如何開發這個 repo」上，不改產品功能。若要把 agent 做進產品，是另一個決策，需要先改 spec。

## 現況盤點

| 圖上的層 | 已存在 | 缺口 |
|---|---|---|
| Context／Memory／Skills | spec.md、roadmap.md、CHANGELOG.md、i18n 型別強制 | 沒有 AGENTS.md／harness 目錄 |
| Planner／Executor／Reviewer | plan mode、subagent、code-review／tdd／diagnosing-bugs skill | 角色與交接未明文化 |
| Workflow | M0–M6 里程碑＋Gate、PR 流程 | 每個任務的固定循環未明文化 |
| Tool Registry／Gateway | npm scripts、preload 白名單、sandbox、CSP | 工具 Scope／Timeout／Retry 清單、agent 權限政策 |
| Git／CI/CD／DB／API／Cloud | ci.yml、release.yml、IndexedDB 草稿 | v1.0 tag、CI 遠端驗證、branch protection |
| Verifier | Vitest 187 測試、80% 覆蓋率門檻、Playwright 20 E2E、axe、typecheck、lint、AC-1～13 | AC-5／6／7／10、去背重試 E2E、影像回歸、三平台實機 |
| 權限 | Electron 安全模型、Human gate | agent 的 allow／deny 政策 |
| 成本 | 模型選擇、App 預算（300KB gzip、15 秒、120MB 模型） | 任務分級 |

## 指揮鏈（已定）

```
你（Human / 最終決策）
 │ 直接命令
 ▼
Commander（primary／session 模型）
 │
 ├─ planner ──▶ 計畫 ──▶ 【V1 驗計畫】─ PASS ─┐
 │                          └ REJECT ─▶ Commander（改派／修計畫）
 │
 ├─ executor ─▶ 實作＋測試＋證據 ──▶ 【V2 驗成果】─ PASS ─┐
 │                                     └ REJECT ─▶ Commander（退回 executor）
 │
 ├─ reviewer ─▶ 程式碼審查 ── PASS ──▶ Commander 回報你
 │                 └ REJECT ─▶ Commander（退回 executor 或升級給你）
 │
 └─ 不可逆操作（tag／簽章／發布／授權）──▶ 停下來問你
```

## 已拍板的決策

1. **Verifier 的位置**：有 outcome 都要驗。V1 驗計畫、V2 驗成果（程式、測試、證據、文件），由同一個 verifier 角色執行。
2. **獨立驗證**：verifier／reviewer 必須自己重跑指令、對照 AC，不接受 executor 的自述。
3. **模型路由**：先採用下表，之後可用 bake-off 調整；表格需標示輕重。
4. **獨立審查**：reviewer 必須與 executor 使用不同模型。
5. **最終落地位置**：所有 harness 文件收在專案根目錄的 `harness/`，`AGENTS.md` 只當入口，Commander 讀完即可上場。
6. **迴圈上限**：每個 gate 最多退回 2 次，第 3 次升級給使用者並附診斷。
7. **不變綠造假**：不得弱化測試、跳過 Gate、或重跑到過。
8. **不可逆操作**（tag、簽章、發布、授權、刪資料）永遠是 Human gate。

## 角色 → 模型路由（含輕重）

> 本節是討論當時的紀錄；模型路由的現況以 [model-routing.md](./model-routing.md) 為準。

輕重分級對應圖上的成本控制：

| 等級 | 對應圖上 | 用途 | 建議 variant |
|---|---|---|---|
| 輕 | Routine／Small | 格式、i18n、單一測試、資料整理 | low／minimal |
| 中 | Medium | 一般功能、驗證、審查 | high |
| 重 | Large | 架構、跨模組、疑難診斷 | max／xhigh |
| 人 | Human | 發布、簽章、授權、不可逆 | Human gate |

| 角色 | 模型 | 輕重 | Variant | Steps 上限 | 權限 | 必須輸出 |
|---|---|---|---|---|---|---|
| Commander | opencode/subq-savant-1.4-free | 重 | high | 預設 | subagent 白名單只放四個角色 | 彙整、決策、對使用者回報 |
| planner | opencode/nemotron-3.5-super-vl-free | 重 | high | 8 | 讀，不可寫 | 目標、FR／AC、檔案、步驟、驗證指令、風險 |
| verifier | opencode/big-pickle | 中 | — | 12 | 讀＋shell，不可寫 | PASS／REJECT、缺哪個驗收條件、修改點（附 spec 章節） |
| executor | opencode/deepseek-v4.1-flash-free | 重 | max | 20 | 可寫＋shell | 變更摘要、新增測試、指令與結果、AC 證據 |
| reviewer | opencode/muse-ember-1.1-free | 重 | xhigh | 12 | 讀＋shell，不可寫 | findings（file:line，依嚴重度）、PASS／REJECT |

備註：

- 目前 OpenCode 模型皆免費，輕重影響的是時間、context 與風險，不是帳單。
- Ollama 本機模型（gemma3:270m、gemma4:e2b/e4b、qwen2、qwen2.5:1.5b）僅作輕量／離線備援，不用於架構決策。
- 路由只是 agent frontmatter 的一個欄位，隨時可換。

### 任務分級路由

| 任務類型 | 路由 |
|---|---|
| 錯字、格式、i18n 字串 | Commander 直接做，或 executor（輕） |
| 單一 feature／bug fix | planner（中）→ V1 → executor（中）→ V2 → reviewer（中） |
| 架構、跨模組重構、疑難 bug | 全員（重）＋ diagnosing-bugs skill |
| 發布、簽章、授權、刪資料 | Human gate |

## Gateway 權限

`opencode.jsonc` 以 subagent 白名單鎖住指揮鏈（其餘 subagent 一律 deny），並加上檔案與 shell 規則：

- edit deny：`release/**`、`out/**`、`coverage/**`
- shell ask：`git push *`、`git tag *`、`git reset --hard *`、`git clean *`、`npm run dist*`
- 產品端 Gateway（preload 白名單、sandbox、contextIsolation、CSP、local-first）維持不動；要改先改 spec。

## 工具登錄表（Schema／Scope／Timeout／Retry）

| 指令 | Scope | Timeout | Retry |
|---|---|---|---|
| npm run test | 唯讀 | 2 分 | 不需 |
| npm run test:coverage | 唯讀，產 coverage/ | 5 分 | 不需 |
| npm run build | 寫 out/ | 5 分 | 1 次 |
| npm run test:e2e | 需先 build；headless 用 xvfb-run | 每測試 30 秒、全套約 10 分 | CI 1 次 |
| JOYSNAP_ARW_FIXTURE=… npm run test:e2e | 需外部 RAW 檔 | 同上 | 同上 |
| npm run dist:* | 寫 release/ | 數分鐘 | 不重試，人工發起 |

新增聚合指令：

```json
"verify": "npm run typecheck && npm run lint && npm run test:coverage && npm run build"
```

CI 的 quality job 改跑 `npm run verify`；e2e job 維持 `xvfb-run --auto-servernum npm run test:e2e`，Playwright 在 CI 加 1 次 retry。

## 最終目錄結構

```
AGENTS.md                      # 入口：短規則 + 指向 harness/
harness/
  README.md                    # 指揮鏈總覽（Commander 的 playbook）
  roles.md                     # 四個角色的交接契約
  verification.md              # AC / Gate ↔ 證據矩陣
  model-routing.md             # 角色 → 模型（含輕重）與任務分級
opencode.jsonc                 # Gateway 權限、watcher
.opencode/
  agents/{planner,verifier,executor,reviewer}.md
  commands/verify.md           # /verify：跑驗證階梯並回報證據
  skills/joysnap-release/SKILL.md  # 發布前置條件與 human gate
package.json                   # 新增 verify script
.github/workflows/ci.yml       # quality job 改呼叫 npm run verify
default-harness/               # 供其它專案使用的空白模板（僅 .gitkeep）
```

## 落地階段與驗收

| 階段 | 工作 | 驗收 |
|---|---|---|
| P1 | `harness/` 四份文件＋`AGENTS.md` 入口 | 新 session 能正確說出指令、不變量、DoD |
| P2 | `opencode.jsonc` 權限＋watcher | git push 需核准；release/ 無法編輯 |
| P3 | 四個 agent 定義＋`npm run verify`＋CI 改用 verify | verify 一條指令綠燈；verifier／reviewer 能獨立回報 |
| P4 | `/verify` command、發布 skill、模型路由（bake-off 可選） | command／skill 經 verifier PASS |

Harness 本身驗收：新的 agent session 能自己回答四件事——指令是什麼、什麼不能碰、怎麼證明完成、什麼時候該停下來問人。

## 未決事項

1. `AGENTS.md` 語言：已定為 zh-TW（技術名詞保留英文）。
2. CI：已加入 `npm run verify` 與 Playwright CI retry 1 次。
3. v1.0 tag 與簽章仍為 Human gate，尚未排程。

## 風險與取捨

- 文件漂移：harness/ 只放規則與連結，不複製 spec／roadmap。
- 權限摩擦：只有不可逆操作用 ask，其餘 allow。
- Verifier 造假：權限上讓它自己跑 shell，報告須附指令輸出。
- 過度工程：P1–P3 已足夠；P4 只做可重用資產（command／skill），bake-off 視需要。
- 模型能力未知：路由是起始值，以 bake-off 調整。
