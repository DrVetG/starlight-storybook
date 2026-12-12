# 星光故事書（Cathy 專屬）— iPad 安裝與部署指南

## 一、最快在 Mac 本機試用（30 秒）
```bash
cd "/Volumes/備份/我的程式/Cathy故事書"
npm run dev
```
打開瀏覽器前往 `http://localhost:5173` 即可立刻體驗完整介面、水彩插畫、台灣直排注音、19 個台灣國語音檔、爸爸錄音室與兩段式備份。

---

## 二、部署給 iPad 使用（唯一推薦無痛路線：Private Repo + Cloudflare Pages）

> 為什麼一定要 HTTPS？iPad Safari 只有在 HTTPS 網址下才允許麥克風錄音（`getUserMedia`）與離線 PWA（Service Worker）。
> 本專案已將所有故事名稱改為本機 `{childName}` 佔位符並加上 `noindex`，不含任何個資，**切勿套用 Cloudflare Access 登入閘門**（會污染離線 PWA 快取）。

### 步驟 1：推到私有 GitHub Repo 並連結 Cloudflare Pages
1. 在 GitHub 建立一個 **Private Repository**（例如 `starlight-storybook`），將 `/Volumes/備份/我的程式/Cathy故事書` 推送上去。
2. 登入 [Cloudflare Pages](https://pages.cloudflare.com/) → 建立專案 → 選擇該 Private Repo：
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
3. 部署完成後會拿到一組專屬 HTTPS 網址（例如 `https://starlight-storybook-xxx.pages.dev`）。

### 步驟 2：在 iPad 上安裝（重要：先加入主畫面，再做任何下載或錄音！）
1. 用 iPad **Safari** 打開你的 Cloudflare Pages 網址。
2. 畫面會自動顯示「請先加入主畫面再開始」（避免 Safari 分頁與主畫面資料分家）。
3. 點 Safari 右上角 **「分享」圖示 →「加入主畫面」→「新增」**。
4. 回到 iPad 桌面，點擊 **「星光故事書」** 圖示開啟。
5. 點右上角 **「家長專區」**（解開隨機算術題）：
   - 設定小朋友暱稱（例如輸入 `Cathy` 或選附注音的「小星星」）。
   - 點 **「一鍵下載全部離線音檔（約 4.4MB）」**，等顯示「已驗證可離線」即完成！

### 步驟 3：爸爸 3 分鐘錄音與備份
1. 回首頁點 **「爸爸 3 分鐘錄音室」**，依序錄完「睡前主線 6 頁」（約 3 分鐘，可直接喊 Cathy 的名字）。
2. 錄完第 6 頁後，系統會自動合併成單一連續睡前 WAV 檔，確保鎖屏不斷音。
3. 進入 **「家長專區 → 爸爸聲音安全備份」**：
   - 先點「步驟 1：打包備份檔」
   - 再點「步驟 2：分享 / 存入檔案」，存進 iPad 的 **iCloud 檔案** 即可永久保全。

### 睡前小撇步（iPad 設定）
- 進「睡覺純聽版」開始播放後，可直接按 **iPad 電源鍵鎖定螢幕**，或點右上角「黑底睡眠畫面」配合 iPad 系統的「設定 → 螢幕顯示與亮度 → 自動鎖定（2 分鐘）」，讓房間完全無亮光。
