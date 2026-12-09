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
- 可设置平移系数和处理次数，并在当前结果上继续处理
- 可选反色处理，在编码前反转 RGB 颜色并保留透明度
- 可选在图片中保存平移系数和累计处理次数；解混淆导入图片时自动读取并填入参数
- 提供独立的混淆与解混淆操作，可使用对应参数反向还原
- 支持图片缩放、拖动和全屏预览
- 默认导出 JPEG，质量为 1；也可勾选无损输出（PNG）
- 界面支持简体中文、繁體中文和 English

## 使用

在线体验：[Cloudflare Pages](https://gilbertimg.pages.dev/?lang=zh-CN) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=zh-CN)

### 本地运行

克隆或下载整个仓库后，使用现代浏览器打开根目录的 `index.html`。页面通过相对路径加载 `src/` 下的脚本，不使用打包器，也不需要安装依赖。

通过 `file://` 直接打开时 Web Worker 不可用，应用会自动回退到主线程。

仓库中的常规版本通过 CDN 加载 MDUI。需要在无网络环境下使用时，可以下载 GitHub Releases 中的 `gilbertimg-offline.zip`。该离线包由 GitHub Actions 自动整理，包含本地 MDUI 文件，不需要运行时再从 CDN 获取 MDUI。

### 操作说明

| 操作 | 说明 |
| --- | --- |
| 上传 | 点击上传区域、将图片拖入页面，或按 `Ctrl + V` 粘贴 |
| 平移系数 | 控制每次处理的位移量。可填大于 0、小于 1.618 的数，默认值为 `1`；骰子按钮可生成随机值 |
| 处理次数 | 每次点击按设定次数处理，范围为 `1–999999` |
| 反色处理 | 勾选后在编码前反转 RGB 颜色，Alpha 透明度保持不变 |
| 保存混淆参数 | 勾选后将平移系数和累计处理次数写入图片容器；解混淆导入时自动读取并填入。保存的是累计处理次数 |
| 无损输出 | 勾选后以 PNG 编码；未勾选时以 JPEG 质量 1 输出 |
| 开始 | 从当前结果继续执行混淆或解混淆 |
| 还原 | 返回本次载入的原始图片，并重置累计次数 |
| 下载 | 保存当前结果 |

反色处理只影响输出颜色，不改变平移系数、处理次数或累计次数。解混淆时需要使用与混淆过程相同的平移系数和处理次数；如果中途更改过平移系数，应按照当时的参数分段反向处理。

保存混淆参数会写入 PNG 的私有 ancillary chunk（`giTF`）或 JPEG 的 APP15 段，不改变像素数据，标准图像软件会忽略这些数据。部分平台会重新编码并移除未知元数据；此时仍按手动输入的参数解混淆。

## 项目结构

应用入口为根目录的 `index.html`。页面按顺序加载 `src/` 下的原生脚本，不使用打包器；`package.json` 与 `package-lock.json` 仅用于离线 Release 构建，直接运行页面不需要安装依赖。

```text
GilbertIMG/
├── .github/
│   └── workflows/
│       └── release.yml       # 离线版本打包与 Release 更新
├── .gitignore                # Git 忽略规则
├── scripts/
│   └── build-release.mjs     # 离线包构建脚本
├── src/
│   ├── core/                 # Gilbert 曲线、像素置换、反色、元数据与图像编解码
│   ├── workers/              # Web Worker 图像处理
│   ├── components/           # 上传、参数、预览
│   ├── services/             # 图像处理调度与偏好存储
│   ├── i18n/                 # 简体中文、繁體中文、English
│   ├── styles/               # 页面样式
│   ├── boot.js               # 主题与启动逻辑
│   └── app.js                # 页面初始化与工作区控制
├── index.html                # 应用页面
├── 404.html                  # 静态站点的 404 页面
├── favicon.ico               # 网站图标
├── favicon.png               # README 展示图标
├── package.json              # 离线构建配置
├── package-lock.json         # 依赖锁定
├── README.md                 # 简体中文说明
├── README.zh-TW.md           # 繁体中文说明
├── README.en.md              # English documentation
└── LICENSE                   # MIT License
```

GitHub Actions 通过 `npm ci` 安装固定版本的 MDUI，再执行 `npm run build` 生成 `dist/`，并将 `dist/` 打包为 `gilbertimg-offline.zip`。源码页面仍从 CDN 加载 MDUI，只有离线发行包使用本地副本。

## 开发与发布

页面结构由根目录的 `index.html` 组织，核心逻辑位于 `src/`。页面不使用打包器，新增模块时 `index.html` 中的脚本顺序需要与依赖关系一致；Worker 依赖的模块通过 `importScripts` 加载。

本地生成离线包：

```bash
npm ci
npm run build
```

构建结果写入 `dist/`。推送变更到 `main` 后，GitHub Actions 会更新 `latest-build` Release 并生成 `gilbertimg-offline.zip`；离线包包含本地 MDUI 文件，适用于无法访问 CDN 的环境。也可以从 GitHub Actions 页面手动运行 `Release` 工作流。

## 算法原理

1. 根据图片宽高，使用 Gilbert 曲线生成像素遍历顺序 `order`。
2. 根据图片像素总数、平移系数和处理次数计算循环位移：

```text
N = width × height
k = 平移系数
offset = round(((√5 - 1) / 2) × N × k)
shift  = (offset × times) mod N
```

3. 按遍历顺序移动像素：

```text
混淆：dst[order[(i + shift) mod N]] = src[order[i]]
解混淆：dst[order[i]] = src[order[(i + shift) mod N]]
```

4. 如启用反色处理，在编码前对每个像素的 RGB 通道取反，Alpha 通道保持不变。
5. 如启用保存混淆参数，编码后将平移系数和累计处理次数写入图片容器扩展段；该数据不参与像素置换。

在相同平移系数下继续处理会累加位移。该过程属于像素位置置换，不是密码学加密；它适用于图像混淆和视觉效果处理，不应作为保护敏感图片的安全加密方案。

## 格式与注意事项

- 图片在浏览器的 Canvas 中处理，应用不会主动将图片上传到服务器。
- 反色处理仅修改 RGB 通道，Alpha 透明度保持不变。
- 混淆参数以容器扩展段保存，不改变像素数据；社交平台重新编码可能移除该信息。
- 常规网页版本从 CDN 加载 MDUI；离线 Release 已将 MDUI 文件一并打包。
- JPEG 属于有损格式，即使质量设为 1，也不能保证逐像素还原。需要保留像素数据时，请勾选“无损输出”。
- 图片经过社交平台压缩、缩放或格式转换后，像素数据可能发生变化，无法保证准确解混淆。
- 项目是静态网页，可部署到支持静态文件托管的平台。

## 参考

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## 许可证

本项目以 [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE) 发布。
