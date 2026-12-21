# crazygames

## Purpose

CrazyGames 送審版 Glimmer Flip 的建置、平台串接與遊戲內容。程式在 `src/crazygames/`，送審包在 `crazygames/glimmer-flip/`。正式站 `reversi.yanchen.app` 不含這些程式。

## Requirements

### Requirement: 獨立建置
`npm run build:crazygames` SHALL 以 `vite build --mode crazygames` 從 `src/crazygames/index.html` 建置到 `dist-crazygames/`，資源用相對路徑；`crazygames/glimmer-flip/build.sh` 再打包成 `glimmer-flip-crazygames.zip`（index.html 在根目錄）。預設建置與 `--mode worker` 的產物不含 CrazyGames 程式。

#### Scenario: 三種建置（指令檢查）
- **WHEN** 執行 `npm run build`、`npm run build:worker`、`npm run build:crazygames`
- **THEN** 三者都成功；`build-worker/` 的 JS 不含字串 `Glimmer`；`dist-crazygames/index.html` 沒有以 `/` 開頭的資源路徑

### Requirement: 平台串接
遊戲 SHALL 只透過 `public/cg-bridge.js`（`crazygames/shared/cg-bridge.js` 的複本）使用 CrazyGames SDK：loading start/stop、對局開始與結束送 gameplay start/stop、贏下段位對局送 happytime、SDK 的 muteAudio 設定優先；沒有外部登入、外部連結與自訂全螢幕按鈕。存檔用 SDK Data 模組，鍵名 `glimmerflip.v1`，SDK 不可用時用 localStorage（`src/crazygames/progress.js`）。

#### Scenario: SDK local 模式全流程（Playwright）
- **WHEN** 執行 `node crazygames/glimmer-flip/test/verify.mjs`
- **THEN** 首頁一次點擊進入棋盤、教學可跳過、提示與悔棋的 rewarded 廣告循環期間遊戲暫停且靜音、結算 Continue 觸發 midgame、重新整理後星數保留、800×450 與 390×844 文字 ≥11px；結果寫在 `crazygames/glimmer-flip/test/result.md`

### Requirement: 廣告節奏
rewarded 廣告 SHALL 只在玩家按 Hint 或 Undo 時播放，兩者共用 45 秒冷卻；midgame 只在結算後按 Continue 時播放，間隔至少 180 秒（`src/crazygames/platform.js`）。

#### Scenario: 冷卻中的悔棋（Playwright）
- **WHEN** 看完提示廣告後立刻看悔棋按鈕
- **THEN** 按鈕停用並顯示剩餘秒數，冷卻結束後才能再看廣告

### Requirement: 遊戲內容
遊戲 SHALL 有 12 個段位對手（4 個聯盟，`src/crazygames/content/opponents.js`），打贏解鎖下一個，每人最多 3 星；24 題殘局解謎與 60 題每日謎題（`src/crazygames/content/puzzles.json`，由 `npm run puzzles` 以 `src/crazygames/engine/solver.js` 產生，答案限 1～2 個致勝手）；3 項每日目標與連續天數；7 套棋子造型依累積星數解鎖。文字有英文與繁中，依瀏覽器語言切換，英文為 fallback（`src/crazygames/i18n.js`）。

#### Scenario: 內容與進度（自動化測試）
- **WHEN** 執行 `npx vitest run src/crazygames`
- **THEN** 解謎答案與求解器一致、每日目標每天只給一次、解鎖順序正確、所有字串都有 en 與 zh

### Requirement: 美術素材
首頁背景、三張封面、12 位對手頭像與棋盤框 SHALL 使用 `crazygames/glimmer-flip/art-src/` 的插畫原圖，由 `python crazygames/tools/make_art.py` 轉成 `src/crazygames/assets/` 的 WebP 與 `crazygames/glimmer-flip/covers/` 的 PNG。頭像以 `<img loading="lazy">` 載入，缺圖時改顯示 emoji（`src/crazygames/ui/Avatar.jsx:9`）。

#### Scenario: 首次下載（Playwright）
- **WHEN** 執行 `node crazygames/glimmer-flip/test/verify.mjs`
- **THEN** 第一次 gameplay start 前的遊戲檔案 ≤20 MB，只載入第一位對手的頭像，請求明細截圖存成 `crazygames/glimmer-flip/test/10-initial-download.png`

### Requirement: 打擊感
落子、翻面與搶角 SHALL 有動畫與 WebAudio 合成音效。翻面依與落子點的距離每格延遲 55ms（`src/crazygames/ui/BoardView.jsx:6`）。落在角落（`src/crazygames/engine/match.js:88`）時顯示光環與火花，玩家搶到角時加「Corner!」字樣（`src/crazygames/ui/BoardView.jsx:21`、`src/crazygames/ui/MatchScreen.jsx:73`、`src/crazygames/sound.js:101`）。系統開啟減少動態時關閉這些動畫（`src/crazygames/ui/cg.css:330`）。

#### Scenario: 三環境對局（Playwright）
- **WHEN** 執行 `node crazygames/glimmer-flip/test/browsers.mjs`
- **THEN** Chrome 與 Edge 1440×900、Chrome 390×844 觸控各打完一局並贏下，對手頭像圖片載入成功、對局中出現搶角特效、無頁面錯誤；結果寫在 `crazygames/glimmer-flip/test/browsers.md`
