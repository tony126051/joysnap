---
description: 跑驗證階梯並回報證據（typecheck／lint／覆蓋率／build，必要時 E2E）
agent: verifier
subagent: true
---

驗證以下範圍：$ARGUMENTS

步驟：

1. 執行 `npm run verify`，保留 exit code、測試數與覆蓋率摘要。
2. 若範圍涉及 UI／IPC／canvas，先確認已 build，再執行 `npm run test:e2e`（無顯示器時用 `xvfb-run --auto-servernum`）。
3. 對照 `harness/verification.md` 的 V1／V2 檢查清單與相關 AC。
4. 不對任何檔案做修改。

回報：

```
STATUS: PASS | REJECT | BLOCKED
SUMMARY: 一句話
EVIDENCE: 指令、exit code、關鍵輸出
FINDINGS: 依嚴重度，附 file:line
NEXT: 建議下一步
```
