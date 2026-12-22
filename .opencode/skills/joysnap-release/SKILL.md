---
name: JoySnap Release
description: Prepare and gate a JoySnap release - version bump, changelog, three-platform packaging, signing and licensing human gates
---

# JoySnap Release

先確認這是要「發布」，不是一般開發。

## 前置條件（缺一不可）

- [ ] `roadmap.md` 的 M6 Gate 與 `spec.md` §13 AC 矩陣沒有未解 blocker（目前已知未達：AC-5 去背效能、AC-6 效能量測、AC-7 三平台實機、AC-10 全鍵盤）。
- [ ] `npm run verify` 綠燈。
- [ ] E2E 綠燈：`xvfb-run --auto-servernum npm run test:e2e`（Linux headless）。
- [ ] `roadmap.md` 進度記錄與 `CHANGELOG.md` 已更新。

## 步驟

1. 版本升級：`package.json` 的 `version` 與 `CHANGELOG.md` 新增對應段落（SemVer）。
2. 本機打包（可選）：`npm run dist:linux`（輸出到 `release/`，不進版控）。
3. 提交並合併到 `main`。
4. **Human gate**：建立並推送 `v*` tag（會觸發 `release.yml` 三平台打包）。這一步必須由人類核准。
5. 確認 GitHub Actions 三平台產物（AppImage／deb、NSIS、DMG）；未簽章時要說明風險。
6. 發布 GitHub Release 並附上 `CHANGELOG` 摘要。

## 硬規則

- 不得在 agent 內自行 push tag 或發布；`git tag`／`git push` 是 ask 權限，最終決策屬 Human。
- 不得把 `release/` 產物 commit 進版控。
- 程式碼簽章需要憑證（Windows／macOS）；未設定前不得宣稱安裝檔可安全散布。
- `@imgly/background-removal` 是 AGPL-3.0：商用／閉源散布前必須取得 IMG.LY 商業授權或遵循 AGPL。這是法律決策，不是 agent 決策。
- 首頁網址 `https://joysnap.app` 是 placeholder，發布前要換成正式網址。

## 參考

- `roadmap.md` M6
- `spec.md` §13 驗收標準
- `harness/verification.md`
- `.github/workflows/release.yml`
