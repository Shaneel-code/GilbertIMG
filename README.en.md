<div align="center">

<img src="favicon.png" width="88" height="88" alt="GilbertIMG">

<h1>GilbertIMG</h1>

<p><strong>Image scrambling and unscrambling with Gilbert space-filling curves</strong></p>

<p>Pixels are rearranged along a Gilbert curve, changing the image's appearance while retaining as much local spatial correlation as possible.</p>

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

- Processes images locally in the browser; images are not uploaded to a server
- Uses a Gilbert curve to generate the pixel traversal order and supports rectangular dimensions
- Lets you set a `key` and pass count, with further processing applied to the current result
- Provides separate scramble and unscramble actions that can be reversed with the corresponding parameters
- Supports zooming, panning, and fullscreen preview
- Exports JPEG at quality 1 by default, with PNG also available
- Interface available in Simplified Chinese, Traditional Chinese, and English

## Usage

Online: [Cloudflare Pages](https://gilbertimg.pages.dev/?lang=en) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=en)

### Run locally

Download `index.html` from the repository and open it in a modern browser. The application does not require dependency installation or a build step.

The regular repository version loads MDUI from a CDN. For use without an internet connection, download `gilbertimg-offline.zip` from GitHub Releases. This offline package is assembled by GitHub Actions and includes local MDUI files, so the page does not need to fetch MDUI from a CDN at runtime.

### Controls

| Action | Description |
| --- | --- |
| Upload | Select the upload area, drag an image onto the page, or press `Ctrl + V` to paste |
| Key | `0 < key < 1.618`; the default is `1`. The dice button generates a random value |
| Passes | Number of passes to apply per click; range `1–999999` |
| Start | Continue scrambling or unscrambling from the current result |
| Restore | Return to the image loaded in the current session and reset the accumulated pass count |
| Download | Save the current result; choose PNG when lossless pixel data is required |

To unscramble an image, use the `key` and pass count corresponding to the scrambling operation. If the `key` was changed during processing, reverse the operations in segments using their original parameters.

## Project files

The current application uses the root-level `index.html` as its entry point. The page structure, styles, and main interaction logic are kept in that file. The project does not currently use a modular `src/` directory or a separate frontend build process.

```text
GilbertIMG/
├── .github/
│   └── workflows/     # Offline-package workflow
├── index.html          # Application page
├── 404.html            # Static-site 404 page
├── favicon.ico         # Site icon
├── favicon.png         # Icon displayed in the README
├── README.md           # Simplified Chinese documentation
├── README.zh-TW.md     # Traditional Chinese documentation
├── README.en.md        # English documentation
└── LICENSE             # MIT License
```

GitHub Actions prepares the offline distribution package with local MDUI files. This workflow packages and publishes the offline version; it does not mean that the application source uses a modular directory structure or requires a build step to run.

## Development and releases

To modify the application, edit `index.html` directly. The regular web version does not require dependency installation or a build step.

GitHub Actions updates the `latest-build` Release after changes are pushed to `main` and creates `gilbertimg-offline.zip`. The archive includes local MDUI files for environments where the CDN is unavailable. You can also run the `Release` workflow manually from the GitHub Actions page.

## Algorithm

1. Generate the pixel traversal order, `order`, from the image dimensions using a Gilbert curve.
2. Calculate the cyclic shift from the pixel count, `key`, and pass count:

```text
N = width × height
offset = round(((√5 - 1) / 2) × N × key)
shift  = (offset × times) mod N
```

3. Move pixels along the traversal order:

```text
scramble:   dst[order[(i + shift) mod N]] = src[order[i]]
unscramble: dst[order[i]] = src[order[(i + shift) mod N]]
```

Repeated processing with the same `key` accumulates the shift. This is a pixel-position permutation, not cryptographic encryption. It is intended for image scrambling and visual effects, not for securely protecting sensitive images.

## Formats and notes

- Images are processed in the browser using Canvas. The application does not upload them to a server.
- The regular web version loads MDUI from a CDN; the offline Release includes the MDUI files locally.
- JPEG is lossy. Even at quality 1, it cannot guarantee pixel-exact restoration. Choose PNG when the original pixel data must be preserved.
- Images recompressed, resized, or converted by social platforms may no longer be accurately unscrambled.
- The project is a static website and can be deployed to any static hosting service.

## References

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## License

Released under the [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE).
