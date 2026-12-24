# JoySnap

[繁體中文](#繁體中文) ｜ [English](#english)

跨平台桌面大頭貼製作工具：拍攝或匯入照片、AI 去背、換背景、修圖、匯出。
Cross-platform desktop avatar editor: capture or import a photo, remove the background, swap it, retouch, and export.

---

## 繁體中文

JoySnap 是以 **TypeScript** 開發的桌面大頭貼製作工具，支援 **Windows、macOS、Linux**。影像全程在本機處理，不上傳。

### 功能

- **拍攝／匯入**：相機拍攝（鏡像、倒數、裝置切換、連拍挑選）、JPG／PNG／WebP／HEIC／RAW（ARW 等）、EXIF 轉正
- **編輯**：1:1／4:5／3:4／16:9 裁切、縮放、旋轉、翻轉、方形／圓形遮罩
- **AI 去背**：一鍵去背、筆刷微調、羽化、邊緣位移、進度與取消
- **局部遮罩**：線性／徑向／主體／筆刷遮罩、反轉、每個遮罩獨立的局部調整
- **背景**：透明、純色、漸層、模糊原圖、原圖、自訂圖片
- **調整**：色調／色彩／存在感、曲線、HSL、顏色分級、PureSignal 降噪、銳化、柔化、多種濾鏡與特效、比較模式
- **匯出**：PNG／JPEG／WebP、常用尺寸、自訂尺寸、圓形輸出、批次匯出多尺寸、原生存檔對話框
- **其他**：Undo／Redo、多草稿管理、最近開啟檔案、zh-TW／zh-CN／en／ja 介面、深色模式

### 狀態

目前版本 **0.1.0**（M0–M5 完成，M6 打包管線就緒）。

- Linux 安裝檔（AppImage 與 deb）已完成實機安裝與主流程驗證，作為 **Linux-first v1.0.0** 正式目標
- Windows／macOS 安裝檔由 GitHub Actions Release workflow 產出，目前為**無簽章實驗性建置**（尚未於實機驗證）
- 尚未設定程式碼簽章與自動更新（見 [docs/signing-auto-update-plan.md](./docs/signing-auto-update-plan.md)）

### 環境需求

- Node.js 22+
- npm 10+

### 常用指令

```bash
npm install        # 安裝依賴
npm run dev        # 開發模式（Electron + Vite HMR）
npm run typecheck  # TypeScript 型別檢查
npm run lint       # ESLint
npm run test       # Vitest 單元／元件測試
npm run test:coverage # 測試 + 覆蓋率（src/lib 門檻 80%）
npm run build      # 建置到 out/
npm run test:e2e   # Playwright Electron E2E（需先 build）
npm run dist:linux # 打包 Linux（AppImage + deb）
npm run dist:win   # 打包 Windows（NSIS）
npm run dist:mac   # 打包 macOS（DMG）
```

### 隱私

所有影像處理都在您的電腦上完成，照片不會離開裝置。首次使用去背時會下載 AI 模型並快取。詳見 [PRIVACY.md](./PRIVACY.md)。

### 文件

- [spec.md](./spec.md) — 產品規格
- [roadmap.md](./roadmap.md) — 實作路線圖與進度記錄
- [CHANGELOG.md](./CHANGELOG.md) — 變更記錄

### 授權注意事項

`@imgly/background-removal` 為 **AGPL-3.0**；商用／閉源散布前需評估向 IMG.LY 取得商業授權或遵循 AGPL。其餘套件多為 MIT。

### 疑難排解

App 意外結束時，Main 行程會把原因寫入 userData 下的 `crash.log`：

- Linux：`~/.config/joysnap/crash.log`
- Windows：`%APPDATA%\joysnap\crash.log`
- macOS：`~/Library/Application Support/joysnap/crash.log`

目前版本停用硬體加速（軟體渲染），以避開部分內建顯示驅動在大量 canvas 操作後的卡頓。

---

## English

JoySnap is a desktop avatar editor written in **TypeScript** for **Windows, macOS and Linux**. Every image is processed locally and never uploaded.

### Features

- **Capture / import**: webcam capture (mirror, countdown, device switch, burst selection), JPG/PNG/WebP/HEIC/RAW (ARW and more), EXIF orientation
- **Editing**: 1:1 / 4:5 / 3:4 / 16:9 crop, zoom, rotate, flip, square/circle masks
- **AI cutout**: one-click background removal, brush refinement, feather, edge shift, progress and cancel
- **Local masks**: linear/radial/subject/brush masks, invert, per-mask adjustments
- **Backgrounds**: transparent, solid, gradient, blurred original, original, custom image
- **Adjustments**: tone/color/presence, curves, HSL, color grading, PureSignal denoise, sharpen, smooth, many filters and effects, compare mode
- **Export**: PNG/JPEG/WebP, common sizes, custom size, circular output, batch export of multiple sizes, native save dialog
- **Extras**: undo/redo, multi-draft management, recent files, zh-TW/zh-CN/en/ja UI, dark mode

### Status

Current version **0.1.0** (M0–M5 complete, M6 packaging pipeline ready).

- Linux packages can be built locally (AppImage and deb in `release/`, not committed)
- Windows/macOS packages are produced by the GitHub Actions release workflow
- Code signing and auto-update are not configured yet

### Requirements

- Node.js 22+
- npm 10+

### Commands

```bash
npm install        # install dependencies
npm run dev        # development (Electron + Vite HMR)
npm run typecheck  # TypeScript checks
npm run lint       # ESLint
npm run test       # Vitest unit/component tests
npm run test:coverage # tests + coverage (src/lib threshold 80%)
npm run build      # build to out/
npm run test:e2e   # Playwright Electron E2E (build first)
npm run dist:linux # package Linux (AppImage + deb)
npm run dist:win   # package Windows (NSIS)
npm run dist:mac   # package macOS (DMG)
```

### Privacy

All image processing happens on your computer; photos never leave the device. The AI model is downloaded and cached on first cutout use. See [PRIVACY.md](./PRIVACY.md).

### Documentation

- [spec.md](./spec.md) — product specification (Traditional Chinese)
- [roadmap.md](./roadmap.md) — implementation roadmap and progress log (Traditional Chinese)
- [CHANGELOG.md](./CHANGELOG.md) — change log

### Third-party licensing

`@imgly/background-removal` is licensed under **AGPL-3.0**. Evaluate a commercial license from IMG.LY or AGPL compliance before commercial/closed-source distribution. Most other packages are MIT.

### Troubleshooting

If the app exits unexpectedly, the main process writes the reason to `crash.log` in the userData directory:

- Linux: `~/.config/joysnap/crash.log`
- Windows: `%APPDATA%\joysnap\crash.log`
- macOS: `~/Library/Application Support/joysnap/crash.log`

This version runs with hardware acceleration disabled (software rendering) to avoid stalls seen with some integrated-GPU drivers after heavy canvas use.
