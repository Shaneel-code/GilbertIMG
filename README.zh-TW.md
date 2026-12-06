<div align="center">

<img src="favicon.png" width="88" height="88" alt="GilbertIMG">

<h1>GilbertIMG</h1>

<p><strong>基於 Gilbert 空間填充曲線的圖片混淆 / 解混淆工具</strong></p>

<p>像素沿曲線平移，保留空間相關性，混淆後仍能被 JPEG 有效壓縮。</p>

<p>
  <a href="https://gilbertimg.pages.dev/?lang=zh-TW">
    <img src="https://img.shields.io/badge/%E7%B7%9A%E4%B8%8A%E9%AB%94%E9%A9%97-gilbertimg.pages.dev-4f1787?style=for-the-badge&logo=cloudflare&logoColor=white" alt="線上體驗 GilbertIMG">
  </a>
</p>

<p>
  <a href="https://www.mdui.org/"><img src="https://img.shields.io/badge/MDUI-2-4f1787?style=flat-square" alt="MDUI 2"></a>
  <a href="https://github.com/Shaneel-code/GilbertIMG"><img src="https://img.shields.io/badge/GitHub-Shaneel--code%2FGilbertIMG-181717?style=flat-square&logo=github" alt="GitHub 儲存庫"></a>
  <img src="https://img.shields.io/badge/%E7%B4%94%E5%89%8D%E7%AB%AF-%E6%9C%AC%E5%9C%B0%E8%99%95%E7%90%86-2e7d32?style=flat-square" alt="純前端，本機處理">
  <a href="https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License"></a>
  <br>
  <sub><a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a></sub>
</p>

</div>


## 特性

- 純前端處理，圖片不會上傳
- Gilbert 曲線支援任意矩形尺寸
- 自訂 `key` 與處理次數，支援累計處理
- 混淆、解混淆相互獨立，可按相同參數反向還原
- 支援縮放、拖曳和全螢幕預覽
- 預設 JPEG，品質 1；可切換 PNG 無損輸出
- 介面支援簡體中文、繁體中文與 English

## 使用

線上體驗：[Cloudflare Pages](https://gilbertimg.pages.dev/?lang=zh-TW) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=zh-TW)

本機使用：直接用瀏覽器開啟 `index.html`。無需安裝依賴或建置；如需離線使用，請先本地化 MDUI 的 CSS / JS。

| 操作 | 說明 |
| --- | --- |
| 上傳 | 點擊上傳框、拖曳圖片，或按 `Ctrl + V` 貼上 |
| 平移係數 | `0 < key < 1.618`，預設 `1`；骰子可隨機取值 |
| 處理次數 | 每次點擊按該數值累加，範圍 `1–999999` |
| 開始 | 在目前結果上繼續混淆或解混淆 |
| 還原 | 回到本次載入的圖片，並清零累計次數 |
| 下載 | 儲存目前結果；需要精確還原時勾選 PNG |

解混淆需使用與混淆相同的 `key` 和累計次數。中途換過 `key` 時，要按原來的分段參數逐步還原。

## 專案結構

```text
GilbertIMG/
├── index.html
├── src/
│   ├── core/            # Gilbert 曲線、像素置換、圖像編解碼
│   ├── workers/         # 背景像素處理
│   ├── components/      # 上傳、參數、預覽
│   ├── services/        # 圖像處理調度、偏好儲存
│   ├── i18n/            # 簡體中文、繁體中文、English
│   ├── styles/          # 頁面樣式
│   ├── boot.js          # 主題預設與手勢縮放阻止
│   └── app.js           # 頁面初始化與工作區控制
```

`index.html` 在 `<head>` 中載入 `src/styles/index.css`，並按順序載入 `src` 下的腳本。用 `file://` 開啟頁面時 Worker 不可用，`ImageService` 自動回退到主執行緒。

## 開發

頁面不需要建置步驟，修改 `src` 後重新整理瀏覽器即可。

## 發佈

推送 `main` 後，GitHub Actions 會重新建置 `latest-build` Release，資產為 `gilbertimg-offline.zip`，其中 MDUI 使用本機檔案。也可以在 Actions 中手動執行 `Release`。

## 演算法

1. 用 Gilbert 曲線產生像素遍歷順序 `order`
2. 計算位移：

```text
N = width × height
offset = round(((√5 - 1) / 2) × N × key)
shift  = (offset × times) mod N
```

3. 按順序平移像素：

```text
混淆：dst[order[(i + shift) mod N]] = src[order[i]]
解混淆：dst[order[i]] = src[order[(i + shift) mod N]]
```

同一 `key` 下多次處理會累加位移；JPEG 有損，需要逐像素還原時請使用 PNG。

## 說明

- 圖片只在瀏覽器 Canvas 中處理，不會上傳；頁面會從 CDN 載入 MDUI。
- 社交平台二次壓縮或縮放後，像素資訊無法精確還原。
- 純靜態網站，可直接部署到任意靜態託管。

## 參考

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## 授權

本專案以 [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE) 發布。
