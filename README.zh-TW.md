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
- 可設定平移係數與處理次數，並在目前結果上繼續處理
- 可選反色處理，在編碼前反轉 RGB 顏色並保留透明度
- 可選在圖片中儲存平移係數與累計處理次數；解混淆匯入圖片時自動讀取並填入參數
- 提供獨立的混淆與解混淆操作，可使用對應參數反向還原
- 支援圖片縮放、拖曳與全螢幕預覽
- 預設匯出 JPEG，品質為 1；也可勾選無損輸出（PNG）
- 介面支援簡體中文、繁體中文與 English

## 使用方式

線上體驗：[Cloudflare Pages](https://gilbertimg.pages.dev/?lang=zh-TW) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=zh-TW)

### 本機執行

複製或下載完整儲存庫後，使用現代瀏覽器開啟根目錄的 `index.html`。頁面透過相對路徑載入 `src/` 下的原生指令碼，不使用打包器，也不需要安裝依賴。

透過 `file://` 直接開啟時，Web Worker 無法使用，應用程式會自動回退至主執行緒。

儲存庫中的一般版本會透過 CDN 載入 MDUI。若要在沒有網路的環境中使用，請從 GitHub Releases 下載 `gilbertimg-offline.zip`。此離線套件由 GitHub Actions 整理，內含本機 MDUI 檔案，執行時不必再從 CDN 載入 MDUI。

### 操作說明

| 操作 | 說明 |
| --- | --- |
| 上傳 | 點擊上傳區域、將圖片拖曳至頁面，或按 `Ctrl + V` 貼上 |
| 平移係數 | 控制每次處理的位移量。可填大於 0、小於 1.618 的數，預設值為 `1`；骰子按鈕可產生隨機值 |
| 處理次數 | 每次點擊套用的處理次數，範圍為 `1–999999` |
| 反色處理 | 勾選後在編碼前反轉 RGB 顏色，Alpha 透明度保持不變 |
| 儲存混淆參數 | 勾選後將平移係數與累計處理次數寫入圖片容器；解混淆匯入時自動讀取並填入。儲存的是累計處理次數 |
| 無損輸出 | 勾選後以 PNG 編碼；未勾選時以 JPEG 品質 1 輸出 |
| 開始 | 從目前結果繼續執行混淆或解混淆 |
| 還原 | 回到本次載入的原始圖片，並重設累計次數 |
| 下載 | 儲存目前結果 |

反色處理只影響輸出顏色，不改變平移係數、處理次數或累計次數。解混淆時，必須使用與混淆操作相對應的平移係數和處理次數；如果處理途中曾更改平移係數，應依照原本的參數分段逐步反向處理。

儲存混淆參數會寫入 PNG 的私有 ancillary chunk（`giTF`）或 JPEG 的 APP15 段，不改變像素資料，標準影像軟體會忽略這些資料。部分平台會重新編碼並移除未知中繼資料；此時仍依手動輸入的參數解混淆。

## 專案結構

應用程式入口為根目錄的 `index.html`。頁面依序載入 `src/` 下的原生指令碼，不使用打包器；`package.json` 與 `package-lock.json` 僅用於離線 Release 建置，直接執行頁面不需要安裝依賴。

```text
GilbertIMG/
├── .github/
│   └── workflows/
│       └── release.yml       # 離線版本打包與 Release 更新
├── .gitignore                # Git 忽略規則
├── scripts/
│   └── build-release.mjs     # 離線套件建置指令碼
├── src/
│   ├── core/                 # Gilbert 曲線、像素置換、反色、中繼資料與圖片編解碼
│   ├── workers/              # Web Worker 圖片處理
│   ├── components/           # 上傳、參數、預覽
│   ├── services/             # 圖片處理排程與偏好儲存
│   ├── i18n/                 # 簡體中文、繁體中文、English
│   ├── styles/               # 頁面樣式
│   ├── boot.js               # 主題與啟動邏輯
│   └── app.js                # 頁面初始化與工作區控制
├── index.html                # 應用程式頁面
├── 404.html                  # 靜態網站的 404 頁面
├── favicon.ico               # 網站圖示
├── favicon.png               # README 顯示用圖示
├── package.json              # 離線建置設定
├── package-lock.json         # 依賴鎖定
├── README.md                 # 簡體中文說明
├── README.zh-TW.md           # 繁體中文說明
├── README.en.md              # English documentation
└── LICENSE                   # MIT License
```

GitHub Actions 透過 `npm ci` 安裝固定版本的 MDUI，再執行 `npm run build` 產生 `dist/`，並將 `dist/` 打包為 `gilbertimg-offline.zip`。原始碼頁面仍從 CDN 載入 MDUI，只有離線發行套件使用本機副本。

## 開發與發佈

頁面結構由根目錄的 `index.html` 組織，核心邏輯位於 `src/`。專案不使用打包器，新增模組時 `index.html` 中的指令碼順序需要與依賴關係一致；Worker 依賴的模組透過 `importScripts` 載入。

在本機產生離線套件：

```bash
npm ci
npm run build
```

建置結果寫入 `dist/`。推送變更至 `main` 後，GitHub Actions 會更新 `latest-build` Release 並產生 `gilbertimg-offline.zip`；離線套件包含本機 MDUI 檔案，適用於無法連線至 CDN 的環境。也可以從 GitHub Actions 頁面手動執行 `Release` 工作流程。

## 演算法

1. 根據圖片尺寸，使用 Gilbert 曲線產生像素遍歷順序 `order`。
2. 根據像素總數、平移係數與處理次數計算循環位移：

```text
N = width × height
k = 平移係數
offset = round(((√5 - 1) / 2) × N × k)
shift  = (offset × times) mod N
```

3. 按照遍歷順序移動像素：

```text
混淆：dst[order[(i + shift) mod N]] = src[order[i]]
解混淆：dst[order[i]] = src[order[(i + shift) mod N]]
```

4. 如啟用反色處理，在編碼前對每個像素的 RGB 通道取反，Alpha 通道保持不變。
5. 如啟用儲存混淆參數，編碼後將平移係數與累計處理次數寫入圖片容器擴充段；該資料不參與像素置換。

使用相同平移係數重複處理時，位移會持續累加。這個過程屬於像素位置置換，並非密碼學加密；適合用於圖片混淆與視覺效果，不應作為保護敏感圖片的安全加密方案。

## 格式與注意事項

- 圖片透過瀏覽器 Canvas 在本機處理，應用程式不會將圖片上傳至伺服器。
- 反色處理僅修改 RGB 通道，Alpha 透明度保持不變。
- 混淆參數以容器擴充段儲存，不改變像素資料；社群平台重新編碼可能移除該資訊。
- 一般網頁版本會從 CDN 載入 MDUI；離線 Release 則已將 MDUI 檔案一併打包。
- JPEG 是有損格式，即使品質設為 1，也無法保證逐像素還原。需要保留原始像素資料時，請勾選「無損輸出」。
- 圖片經過社群平台重新壓縮、縮放或轉換格式後，像素資料可能改變，無法保證準確解混淆。
- 本專案是靜態網站，可部署至任何支援靜態檔案的託管服務。

## 參考資料

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## 授權

本專案以 [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE) 發布。
