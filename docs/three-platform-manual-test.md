# 三平台實機手動測試清單（T11）

狀態：🟡 **清單已完成，Windows／macOS 實機待 Human 執行**（Linux 已完成）
對應：spec §12「手動：Windows / macOS / Linux 實機與相機」、AC-7、AC-3、AC-12、AC-13

本清單只記錄**需在真實安裝檔與實體硬體上操作**的項目；自動化 E2E 已涵蓋的功能不重複手動測，但安裝／權限／相機／原生對話框必須實機確認。

## 執行環境

| 平台 | 安裝檔 | 打包證據 | 實機狀態 |
|---|---|---|---|
| Linux | AppImage + deb（`electron-builder.yml`） | Release workflow `ubuntu-latest` 成功 | ✅ 已安裝並跑通主流程；實體相機 1280×720 拍攝成功 |
| Windows | NSIS x64 `.exe` | Release workflow `windows-latest` 成功（120 MB） | ⛔ 無 Windows 實機 |
| macOS | DMG `.dmg` | Release workflow `macos-latest` 成功（122 MB） | ⛔ 無 macOS 實機 |

> 打包成功 ≠ 實機可安裝／可操作。Windows／macOS 的 `blocked: 需硬體` 未解除。

## 測試步驟（每個平台各跑一遍）

每項請記錄：`Pass / Fail`、平台與版本、硬體（相機型號／解析度）、失敗時截圖與錯誤訊息。

### 1. 安裝與啟動
- [ ] 從安裝檔安裝（Linux AppImage 需可執行權限；Windows NSIS 可選安裝目錄；macOS DMG 拖入 Applications）。
- [ ] 首次啟動 ≤ 5 秒到首頁（AC 非功能需求）；無白畫面、無主控台錯誤。
- [ ] 視窗標題、圖示、選單語言（zh-TW 預設）正常。
- [ ] 縮放視窗：窄窗單欄、寬窗雙欄切換正常（FR-SYS-05）。

### 2. 相機與權限
- [ ] 拒絕相機權限 → 顯示明確錯誤與「改用匯入照片」，可順利匯入（AC-4）。
- [ ] 允許相機權限 → 即時預覽、拍照、連拍挑選可用；影像無左右鏡像錯誤。
- [ ] Linux 已測：實體相機 1280×720 ✅。

### 3. 匯入與 RAW／HEIC
- [ ] 匯入 JPEG／PNG 正常；EXIF 方向正確。
- [ ] 匯入 iPhone HEIC（`e2e/fixtures/example.heic` 或實機 HEIC）→ 編輯 → 匯出（AC-12）。
- [ ] （若有 RAW）匯入 Sony ARW → PureSignal RAW 降噪 → 匯出。

### 4. 去背、背景與效能
- [ ] 首頁 → 一鍵去背 → 進度可見 → 模型首次下載（42.3 MB INT8）與快取成功。
- [ ] 模型已快取後單次去背 ≤ 15 秒（AC-5；Linux E2E 計時斷言已通過，Windows／macOS 需實測）。
- [ ] 去背失敗時顯示錯誤與「重試」；取消後可再執行。
- [ ] 透明／純色／漸層／模糊／自訂背景／程序化背景圖庫（≥8 種）皆正常。
- [ ] 筆刷微調（還原／移除、大小／硬度）、羽化、邊緣位移、Undo 正常。

### 5. 編輯、隱私與無障礙
- [ ] 裁切比例／縮放／旋轉／翻轉／圓形預覽；臉部構圖提示可開關（僅預覽）。
- [ ] 調整面板（含自動白平衡、膚色校正、PureSignal）、紅眼去除（塗抹／擦除）、局部遮罩。
- [ ] 按住 Space 比較原圖；Ctrl+Z／Ctrl+Shift+Z 至少 20 步（AC-8）。
- [ ] 全鍵盤完成「匯入 → 裁切 → 去背 → 匯出」（T6 E2E 已自動化，實機再確認原生對話框 focus）。
- [ ] DevTools Network 確認無影像／遮罩上傳（AC-3）；僅模型首次下載連線 `staticimgly.com`。
- [ ] 切換四語（zh-TW／zh-CN／en／ja）無遺漏 key（AC-9）。

### 6. 匯出與草稿
- [ ] 原生「另存新檔」對話框；取消不報錯（AC-13）；PNG（含透明）／JPEG／WebP、圓形輸出、批次匯出正常。
- [ ] 自動保存草稿到 IndexedDB；關閉重開可續用；清除本機資料生效（FR-SYS-02／03）。

## 阻塞與解除條件

| 阻塞 | 解除條件 |
|---|---|
| 無 Windows 實機 | 提供 Windows 10+ 實體或可交互式 VM，安裝 NSIS `.exe` 並執行上述清單 |
| 無 macOS 實機 | 提供 macOS 12+ 實體（DMG 需簽章或手動允許開啟），執行上述清單 |
| 遠端 CI 尚未跑過 | `ci.yml`／`release.yml` 在 GitHub Actions 實際執行並留存 artifact |

Human 完成兩平台清單並回填結果後，才可將 AC-7 與 T11 標為 `done`。
