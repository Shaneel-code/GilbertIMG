<div align="center">

<img src="favicon.png" width="88" height="88" alt="GilbertIMG">

<h1>GilbertIMG</h1>

<p><strong>使用 Gilbert 空間填充曲線進行圖片混淆與解混淆</strong></p>

<p>沿著 Gilbert 曲線重新排列像素，在改變圖片外觀的同時，盡可能保留局部空間相關性。</p>

<p>
  <a href="https://gilbertimg.pages.dev/?lang=zh-TW">
    <img src="https://img.shields.io/badge/線上體驗-gilbertimg.pages.dev-4f1787?style=for-the-badge&logo=cloudflare&logoColor=white" alt="線上體驗 GilbertIMG">
  </a>
</p>

<p>
  <a href="https://www.mdui.org/"><img src="https://img.shields.io/badge/MDUI-2-4f1787?style=flat-square" alt="MDUI 2"></a>
  <a href="https://github.com/Shaneel-code/GilbertIMG"><img src="https://img.shields.io/badge/GitHub-Shaneel--code%2FGilbertIMG-181717?style=flat-square&logo=github" alt="GitHub 儲存庫"></a>
  <img src="https://img.shields.io/badge/純前端-本機處理-2e7d32?style=flat-square" alt="純前端，本機處理">
  <a href="https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License"></a>
  <br>
  <sub><a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a></sub>
</p>

</div>

## 功能特色

- 在瀏覽器本機處理圖片，不會將圖片上傳至伺服器
- 使用 Gilbert 曲線產生像素遍歷順序，支援任意矩形尺寸
- 可設定 `key` 與處理次數，並在目前結果上繼續處理
- 提供獨立的混淆與解混淆操作，可使用對應參數反向還原
- 支援圖片縮放、拖曳與全螢幕預覽
- 預設匯出 JPEG，品質為 1；也可選擇 PNG
- 介面支援簡體中文、繁體中文與 English

## 使用方式

線上體驗：[Cloudflare Pages](https://gilbertimg.pages.dev/?lang=zh-TW) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=zh-TW)

### 本機執行

下載儲存庫中的 `index.html`，使用現代瀏覽器開啟即可。應用程式本身不需要安裝依賴或執行建置。

儲存庫中的一般版本會透過 CDN 載入 MDUI。若要在沒有網路的環境中使用，請從 GitHub Releases 下載 `gilbertimg-offline.zip`。此離線套件由 GitHub Actions 整理，內含本機 MDUI 檔案，執行時不必再從 CDN 載入 MDUI。

### 操作說明

| 操作 | 說明 |
| --- | --- |
| 上傳 | 點擊上傳區域、將圖片拖曳至頁面，或按 `Ctrl + V` 貼上 |
| 平移係數 | `0 < key < 1.618`，預設值為 `1`；骰子按鈕可產生隨機值 |
| 處理次數 | 每次點擊套用的處理次數，範圍為 `1–999999` |
| 開始 | 從目前結果繼續執行混淆或解混淆 |
| 還原 | 回到本次載入的原始圖片，並重設累計次數 |
| 下載 | 儲存目前結果；需要無損保留像素資料時請選擇 PNG |

解混淆時，必須使用與混淆操作相對應的 `key` 和處理次數。如果處理途中曾更改 `key`，應依照原本的參數分段逐步反向處理。

## 專案檔案

目前版本以根目錄的 `index.html` 作為應用程式入口，頁面結構、樣式與主要互動邏輯集中在這個檔案中。專案目前沒有使用模組化的 `src/` 目錄，也不需要獨立的前端建置流程。

```text
GilbertIMG/
├── .github/
│   └── workflows/     # 離線版本打包工作流程
├── index.html          # 應用程式頁面
├── 404.html            # 靜態網站的 404 頁面
├── favicon.ico         # 網站圖示
├── favicon.png         # README 顯示用圖示
├── README.md           # 簡體中文說明
├── README.zh-TW.md     # 繁體中文說明
├── README.en.md        # English documentation
└── LICENSE             # MIT License
```

GitHub Actions 負責整理包含本機 MDUI 檔案的離線發佈套件。這個流程是為了打包及發佈離線版本，並不代表應用程式原始碼採用模組化目錄，或必須建置後才能執行。

## 開發與發佈

修改應用程式時，直接編輯 `index.html` 即可；一般網頁版本不需要安裝依賴或執行建置。

推送變更至 `main` 後，GitHub Actions 會更新 `latest-build` Release，並產生 `gilbertimg-offline.zip`。離線套件內含本機 MDUI 檔案，適合無法連線至 CDN 的環境。也可以在 GitHub Actions 頁面手動執行 `Release` 工作流程。

## 演算法

1. 根據圖片尺寸，使用 Gilbert 曲線產生像素遍歷順序 `order`。
2. 根據像素總數、`key` 與處理次數計算循環位移：

```text
N = width × height
offset = round(((√5 - 1) / 2) × N × key)
shift  = (offset × times) mod N
```

3. 按照遍歷順序移動像素：

```text
混淆：dst[order[(i + shift) mod N]] = src[order[i]]
解混淆：dst[order[i]] = src[order[(i + shift) mod N]]
```

使用相同 `key` 重複處理時，位移會持續累加。這個過程屬於像素位置置換，並非密碼學加密；適合用於圖片混淆與視覺效果，不應作為保護敏感圖片的安全加密方案。

## 格式與注意事項

- 圖片透過瀏覽器 Canvas 在本機處理，應用程式不會將圖片上傳至伺服器。
- 一般網頁版本會從 CDN 載入 MDUI；離線 Release 則已將 MDUI 檔案一併打包。
- JPEG 是有損格式，即使品質設為 1，也無法保證逐像素還原。需要保留原始像素資料時，請選擇 PNG。
- 圖片經過社群平台重新壓縮、縮放或轉換格式後，像素資料可能改變，無法保證準確解混淆。
- 本專案是靜態網站，可部署至任何支援靜態檔案的託管服務。

## 參考資料

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## 授權

本專案以 [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE) 發布。
