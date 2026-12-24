# T8：AI 去噪模型評估

日期：2026-12-24
模式：nanoharness（單模型三 pass 自檢）
範圍：**評估**（調研＋可重現基線），不整合模型、不改產品 render pipeline、不新增依賴、不新增網路請求。

## 1. 結論（先講）

**不建议現在把 AI 去噪模型整合進 JoySnap。** 授權不是阻礙（候選皆 MIT／Apache-2.0），真正的成本是模型檔大小（38–117 MB）、三平台 WebGPU 覆蓋與 WASM 降級、以及 local-first 承諾下「模型下載」必須先改 spec／PRIVACY.md 並經 Human 核準。

若日後解鎖，推薦順序：

1. **SCUNet `color_real_psnr`**（Apache-2.0，FP16 ONNX 約 37.7 MB，blind real、dynamic H/W 8 對齊）— 最適合「不知道 ISO／噪聲強度」的個人照片。
2. **NAFNet-SIDD-width32**（MIT，FP16 ONNX 59 MB，固定 16 倍數 tile）— 事業成熟、ONNX 生態完整。

兩者都需先通過 Human gate（見 §5）。

## 2. PureSignal 現有基線（可重現）

工具：`src/features/denoise/evaluation.ts`、`scripts/denoise-evaluation.mjs`
指令：`node --no-warnings scripts/denoise-evaluation.mjs`

決定性 128×128 合成圖（膚色／背景／高對比邊緣）＋高斯雜訊 σ=18（seed 1337），按 `render.ts` 順序（先 `applyNoiseReduction`，再 `waveletDenoise`）量測 MAE／PSNR／8×8 區塊 SSIM：

| 設定 | luma | color | wavelet | MAE | PSNR (dB) | SSIM |
|---|---:|---:|---:|---:|---:|---:|
| off | 0 | 0 | 0 | 14.33 | 23.03 | 0.4775 |
| light | 20 | 25 | 20 | 11.48 | 24.87 | 0.6659 |
| medium | 45 | 50 | 40 | 10.43 | **25.46** | 0.8076 |
| strong | 75 | 70 | 80 | **10.37** | 25.01 | **0.8385** |
| ISO 3200 | 45 | 60 | 55 | 10.73 | 24.97 | 0.8122 |

解讀：現有演算法在合成高斯噪聲下可將 MAE 從 14.33 降到約 10.4、SSIM 從 0.48 升到 0.81–0.84；PSNR 在 medium 達峰值，更強設定會略為過平滑。這也是 T7 Golden 回歸與 T5 基準之外的「品質尺」。

> 注意：此合成資料集與 SIDD／DND 真實噪聲不同，**不能**直接與下列文獻的 40 dB 相比；它只提供 JoySnap 內部的可重現基線與退化偵測。

## 3. 候選模型調研

| 模型 | 授權 | ONNX 大小 | 輸入約束 | 公開品質 | 本機可行性 |
|---|---|---|---|---|---|
| **NAFNet-SIDD-width32**（Megvii，ECCV 2022） | MIT | FP32 117 MB／FP16 59 MB | 16 倍數 tile，NCHW float32 RGB [0,1] | SIDD 39.97 dB（width32）；width64 40.30 dB | ONNX Runtime WASM／WebGPU；256×256 在 RTX 3070 Ti 約 32 ms，CPU 約 563 ms |
| **Restormer real denoising**（CVPR 2022 Oral） | MIT（程式碼＋權重） | `.pth` 約 100 MB（需自行轉 ONNX） | Transformer，高解析需 tile | SIDD/DND 泛化佳（DND 40.03 dB，見 MLX 轉換卡） | 26.1M 參數；尚無現成 Web ONNX 權重，需轉換與驗證 |
| **SwinIR-M colorDN σ25**（ICCVW 2021） | Apache-2.0 | ONNX 約 54.9 MB（σ25） | **固定 128×128**，window-shift 不支援動態 H/W | 特定 σ=25 高斯噪聲的參考基準 | 需手動 tile＋接縫；不適合盲噪聲（ISO 未知） |
| **SCUNet `color_real_psnr`**（Machine Intelligence Research 2023） | Apache-2.0（上游＋ONNX） | FP16 約 37.7 MB／FP32 約 72–75 MB | H/W 需 8 倍數，**動態 H/W** | blind real、忠於輸入（另有 GAN 版會 invent texture，不建議） | ONNX 生態成熟，最適合未知噪聲 |

來源：
- NAFNet：https://github.com/megvii-research/NAFNet/ ；FP16/FP32 ONNX 與 MIT 授權：https://huggingface.co/tomfl/obscura-models ；Qualcomm ONNX 與效能：https://huggingface.co/qualcomm/NAFNet-DeNoise
- Restormer：https://github.com/swz30/Restormer/ ；權重與授權：https://huggingface.co/deepinv/Restormer 、https://huggingface.co/mlx-community/Restormer-real-denoising-fp32
- SwinIR：https://github.com/JingyunLiang/SwinIR/ ；ONNX（固定 128×128）：https://huggingface.co/Heliosoph/swinir-onnx
- SCUNet：https://github.com/cszn/SCUNet ；ONNX 變體與授權：https://huggingface.co/Heliosoph/scunet-onnx 、https://huggingface.co/colpona/dejpeg-models
- ONNX Runtime Web（EP 支援、WASM/WebGPU、CSP／worker）：https://onnxruntime.ai/docs/tutorials/web/ 、https://onnxruntime.ai/docs/tutorials/web/ep-webgpu.html 、https://onnxruntime.ai/docs/tutorials/web/deploy.html

## 4. 與 JoySnap 架構的契合度

- **執行環境已具備**：`@imgly/background-removal` 已打包 `ort.bundle.min-*.mjs`、`ort.webgpu.bundle.min-*.mjs` 與 23.9 MB `ort-wasm-simd-threaded.jsep-*.wasm`，具備 cross-origin isolation、WASM threads 與 CSP `wasm-unsafe-eval`（見 `roadmap.md` 去背效能紀錄）。AI 去噪不需要新 runtime。
- **但 WebGPU 覆蓋不全**：依 ORT Web 相容表，WebGPU 僅 Chromium 系（Windows/macOS/Android），**Safari（macOS/iOS）不支援**，需 WASM 降級；CPU 單張 256×256 tile 約 0.5 秒以上，2048² 需 ~64 tiles，互動預覽不可行，只能做「套用按鈕＋進度」而非即時滑桿。
- **模型分发與 local-first（關鍵阻塞）**：JoySnap 承諾影像不上傳；去背模型採「首次使用下載＋快取」。新增去噪模型若走同一模式，會多一次 38–117 MB 下載，且 `PRIVACY.md`／`spec.md §11` 必須先明確揭示並取得使用者同意（opt-in），不能不聲不響發請求。若改為隨安裝檔打包，Linux AppImage 已 128 MB，會再增加 38–117 MB。
- **管線位置**：去噪應在 `render.ts` 的 `applyAdjustments` 之前／之內以 worker 非同步套用，並與 T7 Golden 框架建立新組 AI 去噪 Golden；不可另寫一套預覽／匯出管線。

## 5. Human gate（解鎖前必須拍板）

1. **授權確認**：四個候選的程式與權重皆為 MIT／Apache-2.0，仍須法務／維護者確認 redistribution 與 NOTICE 檔案要求。
2. **模型分发策略**：隨包（增加安裝檔體積）vs 首次使用 opt-in 下載（需修改 `spec.md §11` 與 `PRIVACY.md`，並提供離線快取與失敗重試）。
3. **平台降級承諾**：macOS/iOS Safari 無 WebGPU 時是否接受 WASM 慢速，或限定僅 Chromium 啟用。
4. **效能門檻**：2048² 在 CPU-only 機器的可接受上限（建議先以 T5 `npm run bench:puresignal -- --check` 同格局建立 AI 模型預算）。
5. **資料與回歸**：建立 SIDD／DND 或固定合成噪聲的 Golden 集，避免模型更新造成輸出漂移。

## 6. 本次產出與驗證

- 新增 `src/features/denoise/evaluation.ts`、`evaluation.test.ts`（3 tests）、`scripts/denoise-evaluation.mjs`
- 重跑 `npm run verify` 與 `DISPLAY=:0 npm run test:e2e` 全綠（見 PR 證據）
- 無新依賴、無網路請求、無產品 render 改動
