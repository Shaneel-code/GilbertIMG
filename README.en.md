<div align="center">

<img src="favicon.png" width="88" height="88" alt="GilbertIMG">

<h1>GilbertIMG</h1>

<p><strong>Image scrambling / unscrambling tool based on Gilbert space-filling curves</strong></p>

<p>Pixels are shifted along the curve, preserving spatial correlation so scrambled images still compress well with JPEG.</p>

<p>
  <a href="https://gilbertimg.pages.dev/?lang=en">
    <img src="https://img.shields.io/badge/Live%20Demo-gilbertimg.pages.dev-4f1787?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Live demo of GilbertIMG">
  </a>
</p>

<p>
  <a href="https://www.mdui.org/"><img src="https://img.shields.io/badge/MDUI-2-4f1787?style=flat-square" alt="MDUI 2"></a>
  <a href="https://github.com/Shaneel-code/GilbertIMG"><img src="https://img.shields.io/badge/GitHub-Shaneel--code%2FGilbertIMG-181717?style=flat-square&logo=github" alt="GitHub repository"></a>
  <img src="https://img.shields.io/badge/Client--side-local%20processing-2e7d32?style=flat-square" alt="Client-side, local processing">
  <a href="https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License"></a>
  <br>
  <sub><a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a></sub>
</p>

</div>


## Features

- Runs entirely in the browser; images are never uploaded
- Gilbert curve supports arbitrary rectangular sizes
- Custom `key` and pass count, with cumulative processing
- Separate scramble and unscramble workspaces; reverse with the same parameters
- Zoom, pan, and fullscreen preview
- JPEG quality 1 by default; optional lossless PNG
- Interface available in Simplified Chinese, Traditional Chinese, and English

## Usage

Online: [Cloudflare Pages](https://gilbertimg.pages.dev/?lang=en) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=en)

Local: open `index.html` directly in a browser. No install or build step is required. For offline use, host the MDUI CSS / JS locally first.

| Action | Description |
| --- | --- |
| Upload | Click the drop zone, drag an image in, or press `Ctrl + V` to paste |
| Key | `0 < key < 1.618`, default `1`; the dice button picks a random value |
| Passes | Added on each click, range `1–999999` |
| Start | Continue scrambling or unscrambling from the current result |
| Restore | Return to the image loaded in this session and reset the total count |
| Download | Save the current result; enable PNG when exact restoration matters |

Unscrambling requires the same `key` and total pass count used for scrambling. If the key changed midway, reverse each segment with its original parameters.

## Project structure

```text
GilbertIMG/
├── index.html
├── src/
│   ├── core/            # Gilbert curve, pixel permutation, image codec
│   ├── workers/         # background pixel processing
│   ├── components/      # upload, controls, preview
│   ├── services/        # processing orchestration, preference storage
│   ├── i18n/            # Simplified Chinese, Traditional Chinese, English
│   ├── styles/          # page styles
│   ├── boot.js          # theme bootstrap and gesture zoom prevention
│   └── app.js           # page initialization and workspace control
```

`index.html` loads `src/styles/index.css` from `<head>` and loads the scripts in `src` in order. When the page is opened through `file://`, the worker is unavailable and `ImageService` falls back to the main thread.

## Development

There is no build step; refresh the browser after editing `src`.

## Release

Pushes to `main` rebuild the `latest-build` GitHub Release. The asset is `gilbertimg-offline.zip`, with MDUI included locally. The workflow can also be run manually from Actions.

## Algorithm

1. Generate the pixel traversal order `order` with a Gilbert curve
2. Compute the shift:

```text
N = width × height
offset = round(((√5 - 1) / 2) × N × key)
shift  = (offset × times) mod N
```

3. Shift pixels along the order:

```text
scramble: dst[order[(i + shift) mod N]] = src[order[i]]
unscramble: dst[order[i]] = src[order[(i + shift) mod N]]
```

Repeated processing with the same `key` accumulates the shift. JPEG is lossy; use PNG when pixel-exact restoration is required.

## Notes

- Images are processed only in the browser Canvas and are never uploaded. MDUI is loaded from a CDN.
- After social platforms recompress or resize an image, the pixel data cannot be restored exactly.
- The site is fully static and can be deployed to any static host.

## References

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## License

Released under the [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE).
