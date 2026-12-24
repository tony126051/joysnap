# Changelog

本專案採用日期型里程碑記錄；版本號遵循 SemVer。

## [1.0.0] - 2026-12-24

Linux-first `v1.0.0` 正式發布版本（M0–M6 完成）。

### Added & Improved

- **AI 去背與效能（AC-5 / AC-6）**：改用 `isnet_quint8`（INT8）模型與 1024px 推論輸入，快取後去背 ≤ 15 秒；補齊去背失敗重試 E2E 與入口 bundle gzip 檢查（262.39 KB / 300 KB）。
- **PureSignal 降噪與 RAW 匯入**：支援 LibRaw WASM（ARW／CR2／NEF／DNG／RAF／RW2／ORF）、FBDD RAW 域降噪、多尺度小波降噪、高 ISO 預設與 `bench:puresignal` 基準測試。
- **人像編輯與局部遮罩**：線性／徑向／主體／筆刷／紅眼去除局部遮罩、自動白平衡與膚色校正、guided filter 進階磨皮、本機臉部構圖輔助提示、延伸濾鏡與特效。
- **圖庫與工作流**：連拍挑選、內建程序化背景圖庫、多草稿管理、最近開啟檔案選單、批次匯出多尺寸、四語介面（zh-TW／zh-CN／en／ja）。
- **工程與測試基礎設施**：專屬影像回歸測試框架（14 組核心管線 Golden PNG）、全鍵盤流程 E2E、打包版實機 E2E（Linux AppImage／deb）、`default-harness/` 通用協作模板。

### Known limitations

- Windows／macOS 安裝檔由 CI 產出，目前為無簽章實驗性建置（尚未於實機驗證）。
- 程式碼簽章與自動更新列為後續迭代（見 `docs/signing-auto-update-plan.md`）。

## [0.1.0] - 2026-12-17

首個可執行版本（M0–M5 完成，M6 打包就緒）。

### Added

- **拍攝與匯入**：相機拍攝（鏡像、倒數、裝置切換）、JPG／PNG／WebP／HEIC 匯入、EXIF 轉正、4096px 正規化。
- **編輯**：1:1／4:5／3:4／16:9 裁切、縮放、旋轉、翻轉、方形／圓形遮罩、拖曳與滾輪縮放。
- **AI 去背**：一鍵去背（Web Worker、進度、可取消、模型快取）、筆刷微調、羽化、邊緣位移。
- **背景**：透明、純色、漸層、模糊原圖、原圖、自訂圖片。
- **調整**：亮度、對比、飽和度、色溫、銳化、柔化、六種濾鏡、比較模式。
- **匯出**：PNG／JPEG／WebP、社群／履歷／高解析／兩吋證件照尺寸、自訂尺寸、圓形輸出、原生存檔對話框、檔案大小預估。
- **其他**：Undo／Redo（20 步）、草稿自動保存與續用、zh-TW／en 介面、深色模式、鍵盤快捷鍵。
- **無障礙**：skip link、ARIA 標籤、`aria-valuetext`、`aria-live`、減少動態效果。

### Known limitations

- Windows／macOS 安裝檔尚未實機驗證；需由各平台的 CI runner 打包。
- 去背效能約 25 秒，尚未達 15 秒目標。
- 去背套件為 AGPL-3.0，商用散布前需評估授權。
- 程式碼簽章與自動更新尚未設定。
