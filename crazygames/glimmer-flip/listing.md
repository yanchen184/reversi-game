# Glimmer Flip — CrazyGames listing

照表格逐欄貼到 CrazyGames 開發者後台的上傳表單。文案是英文，遊戲本身依瀏覽器語系自動切英文／繁中（英文為 fallback）。

| 欄位 | 內容 |
|---|---|
| Game name | Glimmer Flip |
| Upload | `crazygames/glimmer-flip/glimmer-flip-crazygames.zip`（HTML5，index.html 在根目錄；20 個檔、解壓 0.9 MB；第一次 gameplay start 前下載 456 KB／6 個請求，見 `test/10-initial-download.png`） |
| Category | Board（備選 Puzzle） |
| Tags | `board`, `strategy`, `puzzle`, `logic`, `ai`, `classic`, `brain`, `mobile` |
| Orientation | Landscape（直向手機也可玩） |
| Devices | Desktop + Mobile（滑鼠、鍵盤或觸控） |
| Languages | English, Chinese (Traditional) |
| Ads | rewarded：對局中「Hint」（顯示最佳一手）與「Undo」（悔一步），玩家自願按；兩者共用 45 秒冷卻，不會連播。midgame：結算後按「Continue」時（間隔至少 180 秒）。happytime：贏下段位對局時 |
| Covers | `covers/cover-1920x1080.png`、`covers/cover-800x1200.png`、`covers/cover-800x800.png` |

## Short description

Flip the forest to sunlight. Outsmart twelve woodland rivals, crack endgame puzzles and collect glowing stone sets.

## Description

Glimmer Flip is a cozy flip-the-stones strategy game. Place a Sun stone so that a line of Moon stones sits between it and another Sun stone, and the whole line turns to your color. Whoever owns the most stones when neither side can move wins.

- Grove Ladder: twelve forest rivals in four leagues, from Pip the Sprout to the Moonwarden. Rivals get stronger league by league, and many play on boards with rocks that block lines.
- Earn up to 3 stars per rival: win, win by 10 or more, or win by 10 or more without hints or undo.
- 24 endgame puzzles: Sun to move and win against a Moon that answers perfectly.
- A new daily puzzle and three daily goals every day, plus a streak counter.
- Collect stars to unlock six more stone sets, from Ember & Ash to Starlight.
- A short tutorial inside the first match (skippable). A match takes 3–6 minutes. Progress is saved automatically.

## Controls

- Place a stone: click or tap a glowing square
- Keyboard: arrow keys move the cursor, Enter or Space places a stone
- H: hint · U: undo · Esc: back to the menu

## 留存設計（給審核與後續調整參考，不貼進表單）

| 目的 | 做了什麼 | 為什麼 |
|---|---|---|
| 玩 10 分鐘以上 | 12 個段位對手，打贏解鎖下一個，結算直接按 Continue 接下一場 | 一場 3–6 分鐘，「再一個就好」的鏈條讓一次遊玩串 2–4 場 |
| 玩 10 分鐘以上 | 每個對手 3 星（贏／贏 10 子以上／不用提示悔棋贏 10 子以上） | 打贏後還有回頭刷星的理由，也讓提示、悔棋的 rewarded 廣告有取捨 |
| 玩 10 分鐘以上 | 24 題殘局解謎，對手用精確求解器應手 | 對局之外的短關卡，換口味不離開遊戲 |
| 明天回來 | 每日謎題（+2★）與 3 項每日目標（各 +1★），每天換一題 | 每天有新內容與固定獎勵 |
| 明天回來 | 連續天數 streak 顯示在首頁 | 中斷就歸零，形成每天打開的習慣 |
| 收集 | 預設之外的 6 套棋子造型靠累積星數解鎖，首頁顯示「下一套還差幾星」進度條 | 星數有用途，進度條給明確的下一個目標 |
| 第一印象 | 首頁、封面用同一張森林流光插畫，標題與翻面中的日月棋子同框 | 縮圖一眼看出是翻棋，點進來的畫面和封面一致 |
| 想打下一個 | 12 位對手各有原創頭像，天梯上未解鎖的顯示暗色剪影加鎖 | 看得到下一位長什麼樣，給「解鎖它」的動機 |
| 下子手感 | 落子壓扁回彈加漣漪、翻面依距離依序翻轉、搶角有光環火花與「Corner!」字樣，全部配即時合成音效 | 每一步都有回饋，搶角這種關鍵手有獎勵感；系統開啟減少動態時改為靜態顯示 |
