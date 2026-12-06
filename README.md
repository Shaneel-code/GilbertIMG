<div align="center">

<img src="favicon.png" width="88" height="88" alt="GilbertIMG">

<h1>GilbertIMG</h1>

<p><strong>基于 Gilbert 空间填充曲线的图片混淆 / 解混淆工具</strong></p>

<p>像素沿曲线平移，保留空间相关性，混淆后仍能被 JPEG 有效压缩。</p>

<p>
  <a href="https://gilbertimg.pages.dev/?lang=zh-CN">
    <img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-gilbertimg.pages.dev-4f1787?style=for-the-badge&logo=cloudflare&logoColor=white" alt="在线体验 GilbertIMG">
  </a>
</p>

<p>
  <a href="https://www.mdui.org/"><img src="https://img.shields.io/badge/MDUI-2-4f1787?style=flat-square" alt="MDUI 2"></a>
  <a href="https://github.com/Shaneel-code/GilbertIMG"><img src="https://img.shields.io/badge/GitHub-Shaneel--code%2FGilbertIMG-181717?style=flat-square&logo=github" alt="GitHub 仓库"></a>
  <img src="https://img.shields.io/badge/%E7%BA%AF%E5%89%8D%E7%AB%AF-%E6%9C%AC%E5%9C%B0%E5%A4%84%E7%90%86-2e7d32?style=flat-square" alt="纯前端，本地处理">
  <a href="https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License"></a>
  <br>
  <sub><a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a></sub>
</p>

</div>


## 特性

- 纯前端处理，图片不会上传
- Gilbert 曲线支持任意矩形尺寸
- 自定义 `key` 与处理次数，支持累计处理
- 混淆、解混淆相互独立，可按相同参数反向还原
- 支持缩放、拖动和全屏预览
- 默认 JPEG，质量 1；可切换 PNG 无损输出
- 界面支持简体中文、繁體中文与 English

## 使用

在线体验：[Cloudflare Pages](https://gilbertimg.pages.dev/?lang=zh-CN) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=zh-CN)

本地使用：直接用浏览器打开 `index.html`。无需安装依赖或构建；如需离线使用，请先本地化 MDUI 的 CSS / JS。

| 操作 | 说明 |
| --- | --- |
| 上传 | 点击上传框、拖拽图片，或按 `Ctrl + V` 粘贴 |
| 平移系数 | `0 < key < 1.618`，默认 `1`；骰子可随机取值 |
| 处理次数 | 每次点击按该数值累加，范围 `1–999999` |
| 开始 | 在当前结果上继续混淆或解混淆 |
| 还原 | 回到本次载入的图片，并清零累计次数 |
| 下载 | 保存当前结果；需要精确还原时勾选 PNG |

解混淆需使用与混淆相同的 `key` 和累计次数。中途换过 `key` 时，要按原来的分段参数逐步还原。

## 项目结构

```text
GilbertIMG/
├── index.html
├── src/
│   ├── core/            # Gilbert 曲线、像素置换、图像编解码
│   ├── workers/         # 后台像素处理
│   ├── components/      # 上传、参数、预览
│   ├── services/        # 图像处理调度、偏好存储
│   ├── i18n/            # 简体中文、繁體中文、English
│   ├── styles/          # 页面样式
│   ├── boot.js          # 主题预设与手势缩放阻止
│   └── app.js           # 页面初始化与工作区控制
```

`index.html` 在 `<head>` 中加载 `src/styles/index.css`，并按顺序加载 `src` 下的脚本。用 `file://` 打开页面时 Worker 不可用，`ImageService` 自动回退到主线程。

## 开发

页面不需要构建步骤，修改 `src` 后刷新浏览器即可。

## 发布

推送 `main` 后，GitHub Actions 会重新构建 `latest-build` Release，资产为 `gilbertimg-offline.zip`，其中 MDUI 使用本地文件。也可以在 Actions 中手动运行 `Release`。

## 算法

1. 用 Gilbert 曲线生成像素遍历顺序 `order`
2. 计算位移：

```text
N = width × height
offset = round(((√5 - 1) / 2) × N × key)
shift  = (offset × times) mod N
```

3. 按顺序平移像素：

```text
混淆：dst[order[(i + shift) mod N]] = src[order[i]]
解混淆：dst[order[i]] = src[order[(i + shift) mod N]]
```

同一 `key` 下多次处理会累加位移；JPEG 有损，需要逐像素还原时请使用 PNG。

## 说明

- 图片只在浏览器 Canvas 中处理，不会上传；页面会从 CDN 加载 MDUI。
- 社交平台二次压缩或缩放后，像素信息无法精确恢复。
- 纯静态站点，可直接部署到任意静态托管。

## 参考

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## 许可证

本项目以 [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE) 发布。
