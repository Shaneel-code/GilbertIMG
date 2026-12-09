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
- Lets you set a shift factor and pass count, with further processing applied to the current result
- Optional color inversion before encoding; RGB channels are inverted and alpha is preserved
- Optional metadata that stores the shift factor and cumulative pass count; unscramble imports read and fill the parameters automatically
- Provides separate scramble and unscramble actions that can be reversed with the corresponding parameters
- Supports zooming, panning, and fullscreen preview
- Exports JPEG at quality 1 by default; Lossless output (PNG) is also available
- Interface available in Simplified Chinese, Traditional Chinese, and English

## Usage

Online: [Cloudflare Pages](https://gilbertimg.pages.dev/?lang=en) · [GitHub Pages](https://shaneel-code.github.io/GilbertIMG/?lang=en)

### Run locally

Clone or download the full repository and open the root-level `index.html` in a modern browser. The page loads scripts from `src/` through relative paths, uses no bundler, and does not require dependency installation.

When opened directly through `file://`, Web Workers are unavailable and the application falls back to the main thread.

The regular repository version loads MDUI from a CDN. For use without an internet connection, download `gilbertimg-offline.zip` from GitHub Releases. This offline package is assembled by GitHub Actions and includes local MDUI files, so the page does not need to fetch MDUI from a CDN at runtime.

### Controls

| Action | Description |
| --- | --- |
| Upload | Select the upload area, drag an image onto the page, or press `Ctrl + V` to paste |
| Shift factor | Controls the offset applied per pass. Enter a number greater than 0 and less than 1.618; default `1`. The dice button generates a random value |
| Passes | Number of passes to apply per click; range `1–999999` |
| Invert colors | Inverts RGB channels before encoding; alpha transparency is preserved |
| Store scramble parameters | Writes the shift factor and cumulative pass count into the image container; unscramble imports read and fill them automatically. The stored value is the cumulative pass count |
| Lossless output | Encodes as PNG when enabled; otherwise outputs JPEG at quality 1 |
| Start | Continue scrambling or unscrambling from the current result |
| Restore | Return to the image loaded in the current session and reset the accumulated pass count |
| Download | Save the current result |

Color inversion affects only the exported colors; it does not change the shift factor, pass count, or accumulated pass count. To unscramble an image, use the same shift factor and pass count as the scrambling operation. If the shift factor changed during processing, reverse the operations in segments using the parameters used at each stage.

Stored parameters are written to a private ancillary PNG chunk (`giTF`) or a JPEG APP15 segment. Pixel data is unchanged, and standard image software ignores this metadata. Some platforms re-encode images and remove unknown metadata; in that case, unscramble with manually entered parameters.

## Project structure

The application entry point is the root-level `index.html`. The page loads native scripts from `src/` in order and uses no bundler. `package.json` and `package-lock.json` are used only for offline Release builds; running the page directly does not require dependency installation.

```text
GilbertIMG/
├── .github/
│   └── workflows/
│       └── release.yml       # Offline packaging and Release updates
├── .gitignore                # Git ignore rules
├── scripts/
│   └── build-release.mjs     # Offline package build
├── src/
│   ├── core/                 # Gilbert curve, pixel permutation, color inversion, metadata, image codec
│   ├── workers/              # Web Worker image processing
│   ├── components/           # Upload, controls, preview
│   ├── services/             # Processing orchestration and preference storage
│   ├── i18n/                 # Simplified Chinese, Traditional Chinese, English
│   ├── styles/               # Page styles
│   ├── boot.js               # Theme and startup logic
│   └── app.js                # Page initialization and workspace control
├── index.html                # Application page
├── 404.html                  # Static-site 404 page
├── favicon.ico               # Site icon
├── favicon.png               # Icon displayed in the README
├── package.json              # Offline build configuration
├── package-lock.json         # Dependency lockfile
├── README.md                 # Simplified Chinese documentation
├── README.zh-TW.md           # Traditional Chinese documentation
├── README.en.md              # English documentation
└── LICENSE                   # MIT License
```

GitHub Actions installs the pinned MDUI version with `npm ci`, runs `npm run build` to generate `dist/`, and packages `dist/` as `gilbertimg-offline.zip`. Source pages still load MDUI from the CDN; only the offline release uses the local copy.

## Development and releases

The page structure is organized by the root-level `index.html`, with core logic under `src/`. The project uses no bundler; when adding a module, its position in the `index.html` script list must match its dependencies. Modules required by the Worker are loaded through `importScripts`.

To build the offline package locally:

```bash
npm ci
npm run build
```

The build writes to `dist/`. Pushes to `main` update the `latest-build` Release and create `gilbertimg-offline.zip`; the archive includes local MDUI files for environments where the CDN is unavailable. The `Release` workflow can also be run manually from the GitHub Actions page.

## Algorithm

1. Generate the pixel traversal order, `order`, from the image dimensions using a Gilbert curve.
2. Calculate the cyclic shift from the pixel count, shift factor, and pass count:

```text
N = width × height
k = shift factor
offset = round(((√5 - 1) / 2) × N × k)
shift  = (offset × times) mod N
```

3. Move pixels along the traversal order:

```text
scramble:   dst[order[(i + shift) mod N]] = src[order[i]]
unscramble: dst[order[i]] = src[order[(i + shift) mod N]]
```

4. When color inversion is enabled, invert each pixel's RGB channels before encoding; the alpha channel is unchanged.
5. When parameter storage is enabled, write the shift factor and cumulative pass count into container extension segments after encoding; this data does not participate in pixel permutation.

Repeated processing with the same shift factor accumulates the shift. This is a pixel-position permutation, not cryptographic encryption. It is intended for image scrambling and visual effects, not for securely protecting sensitive images.

## Formats and notes

- Images are processed in the browser using Canvas. The application does not upload them to a server.
- Color inversion changes only the RGB channels; alpha transparency is unchanged.
- Scramble parameters are stored in container extension segments without changing pixel data; social platforms may remove this information when re-encoding.
- The regular web version loads MDUI from a CDN; the offline Release includes the MDUI files locally.
- JPEG is lossy. Even at quality 1, it cannot guarantee pixel-exact restoration. Enable Lossless output when the original pixel data must be preserved.
- Images recompressed, resized, or converted by social platforms may no longer be accurately unscrambled.
- The project is a static website and can be deployed to any static hosting service.

## References

- [jiarandiana0307/PicEncrypt](https://github.com/jiarandiana0307/PicEncrypt)
- [singularpoint.cn/hideImg1.html](https://singularpoint.cn/hideImg1.html)
- [MDUI 2](https://www.mdui.org/)
- [pic-scramble](https://github.com/iris10086/pic-scramble/)

## License

Released under the [MIT License](https://github.com/Shaneel-code/GilbertIMG/blob/main/LICENSE).
