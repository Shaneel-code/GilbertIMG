<div align="center">

<img src="favicon.png" width="88" height="88" alt="GilbertIMG">

<h1>GilbertIMG</h1>

<p><strong>基于 Gilbert 空间填充曲线的图片混淆与解混淆工具</strong></p>

<p>沿 Gilbert 曲线重新排列像素，在改变图像外观的同时尽量保留局部空间相关性。</p>

<p>
  <a href="https://gilbertimg.pages.dev/?lang=zh-CN">
    <img src="https://img.shields.io/badge/在线体验-gilbertimg.pages.dev-4f1787?style=for-the-badge&logo=cloudflare&logoColor=white" alt="在线体验 GilbertIMG">
  </a>
</p>

<p>
  <a href="https://www.mdui.org/"><img src="https://img.shields.io/badge/MDUI-2-4f1787?style=flat-square" alt="MDUI 2"></a>
  <a href="https://github.com/Shaneel-code/GilbertIMG"><img src="https://img.shields.io/badge/GitHub-Shaneel--code%2FGilbertIMG-181717?style=flat-square&logo=github" alt="GitHub 仓库"></a>
  <img src="https://img.shields.io/badge/纯前端-本地处理-2e7d32?style=flat-square" alt="纯前端，本地处理">
  <a href="https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License"></a>
  <br>
  <sub><a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a></sub>
</p>

</div>

## 特性

- 在浏览器本地处理图片，不会将图片上传到服务器
- 使用 Gilbert 曲线生成像素遍历顺序，支持任意矩形尺寸
- 可设置 `key` 和处理次数，支持在当前结果上继续处理
- 提供独立的混淆与解混淆操作，可使用对应参数反向还原
- 支持图片缩放、拖动和全屏预览
- 默认导出 JPEG，质量为 1；也可选择 PNG
- 界面支持简体中文、繁體中文和 English

## 使用

在线体验：[Cloudflare Pages](https://gilbertimg.pages.dev/?lang=zh-CN) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=zh-CN)

### 本地运行

下载仓库中的 `index.html`，使用现代浏览器打开即可。应用本身不需要安装依赖或执行构建。

仓库中的常规版本通过 CDN 加载 MDUI。需要在无网络环境下使用时，可以下载 GitHub Releases 中的 `gilbertimg-offline.zip`。该离线包由 GitHub Actions 自动整理，包含本地 MDUI 文件，不需要运行时再从 CDN 获取 MDUI。

### 操作说明

| 操作 | 说明 |
| --- | --- |
| 上传 | 点击上传区域、将图片拖入页面，或按 `Ctrl + V` 粘贴 |
| 平移系数 | `0 < key < 1.618`，默认值为 `1`；骰子按钮可生成随机值 |
| 处理次数 | 每次点击按设定次数处理，范围为 `1–999999` |
| 开始 | 从当前结果继续执行混淆或解混淆 |
| 还原 | 返回本次载入的原始图片，并重置累计次数 |
| 下载 | 保存当前结果；需要无损保存像素数据时选择 PNG |

解混淆时，需要使用与混淆过程相对应的 `key` 和处理次数。如果处理中途更改过 `key`，应按照原来的参数分段逐步反向处理。

## 项目文件

当前版本以根目录中的 `index.html` 作为应用入口，页面结构、样式和主要交互逻辑集中在该文件中。项目没有采用 `src/` 模块目录，也不需要单独的前端构建流程。

```text
GilbertIMG/
├── .github/
│   └── workflows/     # 离线版本打包工作流
├── index.html          # 应用页面
├── 404.html            # 静态站点的 404 页面
├── favicon.ico         # 网站图标
├── favicon.png         # README 展示图标
├── README.md           # 简体中文说明
├── README.zh-TW.md     # 繁体中文说明
├── README.en.md        # English documentation
└── LICENSE             # MIT License
```

GitHub Actions 负责生成包含本地 MDUI 文件的离线分发包。这一流程用于整理和发布离线版本，不代表应用源码采用了模块化目录或需要构建后才能运行。

## 开发与发布

修改应用时，直接编辑 `index.html` 即可；常规网页版本无需安装依赖或执行构建。

仓库的 GitHub Actions 会在推送到 `main` 后更新 `latest-build` Release，并生成 `gilbertimg-offline.zip`。离线包中包含本地 MDUI 文件，适合在无法访问 CDN 的环境中使用。也可以在 GitHub Actions 页面手动运行 `Release` 工作流。

## 算法原理

1. 根据图片宽高，使用 Gilbert 曲线生成像素遍历顺序 `order`。
2. 根据图片像素总数、`key` 和处理次数计算循环位移：

```text
N = width × height
offset = round(((√5 - 1) / 2) × N × key)
shift  = (offset × times) mod N
```

3. 按遍历顺序移动像素：

```text
混淆：dst[order[(i + shift) mod N]] = src[order[i]]
解混淆：dst[order[i]] = src[order[(i + shift) mod N]]
```

在相同 `key` 下继续处理会累加位移。该过程属于像素位置置换，不是密码学加密；它适用于图像混淆和视觉效果处理，不应作为保护敏感图片的安全加密方案。

## 格式与注意事项

- 图片在浏览器的 Canvas 中处理，应用不会主动将图片上传到服务器。
- 常规网页版本从 CDN 加载 MDUI；离线 Release 已将 MDUI 文件一并打包。
- JPEG 属于有损格式，即使质量设为 1，也不能保证逐像素还原。需要保留像素数据时，请选择 PNG。
- 图片经过社交平台压缩、缩放或格式转换后，像素数据可能发生变化，无法保证准确解混淆。
- 项目是静态网页，可部署到支持静态文件托管的平台。

## 参考

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## 许可证

本项目以 [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE) 发布。
