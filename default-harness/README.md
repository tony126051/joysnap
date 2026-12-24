# default-harness

可複製到任何新專案的 AI Agent 協作開發模板，包含：

- [AGENTS.md](./AGENTS.md)：專案入口規則（指令表、架構不變量、四條核心工程與驗證規範、DoD）。
- [harness/README.md](./harness/README.md)：多模型協作 playbook（microharness：Commander → planner / verifier / executor / reviewer）。
- [harness/nanoharness.md](./harness/nanoharness.md)：單模型工作模式（三頂帽子、三個 pass、self-check 規則）。
- [harness/roles.md](./harness/roles.md)：各角色權限、步數上限與回報格式契約。
- [harness/verification.md](./harness/verification.md)：L0–L5 證據階梯、V1／V2 檢查清單與 AC 矩陣模板。

## 5 分鐘啟用方式

1. 將 `default-harness/AGENTS.md` 與 `default-harness/harness/` 複製到目標專案根目錄。
2. 替換 `AGENTS.md` 中的 `<PROJECT_NAME>`、`<TECH_STACK>`、常用指令表與架構不變量。
3. 在目標專案建立 `spec.md` 與 `roadmap.md`（或對應你既有的規格／進度追蹤文件）。
4. 視環境選擇模式：
   - **單一模型**：直接依 `harness/nanoharness.md` 執行。
   - **多模型／Subagent**：依 `harness/README.md` 指派角色（務必讓 `reviewer` 與 `executor` 使用不同模型）。
