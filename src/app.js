(function () {
  "use strict";

  const { Uploader, Controls, Preview } = window.GilbertIMG.components;
  const { ImageService, nextFrame } = window.GilbertIMG.imageService;
  const storage = window.GilbertIMG.storageService;
  const I18N = {
    "zh-CN": window.GilbertIMG.i18n.zhCN,
    "zh-TW": window.GilbertIMG.i18n.zhTW,
    en: window.GilbertIMG.i18n.en
  };

  const MIN_BUSY_MS = 240;
  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  let currentLang = "zh-CN";

  function normalizeLang(value) {
    const tag = String(value || "").trim().toLowerCase().replace(/_/g, "-");
    if (!tag) return "";
    if (tag === "zh-tw" || tag === "zh-hk" || tag === "zh-mo" || tag === "zh-hant") return "zh-TW";
    if (tag.startsWith("zh")) {
      return tag.includes("-tw") || tag.includes("-hk") || tag.includes("-mo") || tag.includes("hant")
        ? "zh-TW"
        : "zh-CN";
    }
    if (tag.startsWith("en")) return "en";
    return "";
  }

  function detectBrowserLanguage() {
    const languages = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language];
    for (const language of languages) {
      const normalized = normalizeLang(language);
      if (normalized) return normalized;
    }
    return "";
  }

  function detectLanguage() {
    const param = normalizeLang(new URLSearchParams(location.search).get("lang"));
    if (param) return param;

    const saved = normalizeLang(storage.readLanguage());
    if (saved && storage.isLanguageManual()) return saved;

    return detectBrowserLanguage() || "zh-CN";
  }

  function t(key, vars = {}) {
    const dictionary = I18N[currentLang] || I18N["zh-CN"];
    const template = dictionary[key] ?? I18N["zh-CN"][key] ?? key;
    return String(template).replace(/\{(\w+)\}/g, (match, name) => (
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
    ));
  }

  function countText(value) {
    const number = Number(value) || 0;
    if (currentLang === "en") return `${number} ${number === 1 ? "pass" : "passes"}`;
    return `${number} 次`;
  }

  function setText(scope, selector, key) {
    const element = $(selector, scope);
    if (element) element.textContent = t(key);
  }

  function setLabel(element, key) {
    if (!element) return;
    const text = t(key);
    const textNode = Array.from(element.childNodes).find((node) => (
      node.nodeType === Node.TEXT_NODE && node.nodeValue.trim()
    ));
    if (textNode) textNode.nodeValue = text;
    else element.append(text);
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const value = bytes / Math.pow(1024, index);
    return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
  }

  function replayAnimation(element, className) {
    if (!element) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);

    const handleEnd = (event) => {
      if (event.target !== element) return;
      element.classList.remove(className);
      element.removeEventListener("animationend", handleEnd);
    };
    element.addEventListener("animationend", handleEnd);
  }

  function applyUiTextGlobal() {
    document.title = t("meta.title");
    const description = $('meta[name="description"]');
    if (description) description.setAttribute("content", t("meta.description"));

    const helpOpen = $(".help-open");
    if (helpOpen) {
      helpOpen.setAttribute("aria-label", t("help.label"));
      helpOpen.setAttribute("title", t("help.label"));
    }

    const langToggle = $(".lang-toggle");
    if (langToggle) {
      langToggle.setAttribute("aria-label", t("lang.label"));
      langToggle.setAttribute("title", t("lang.label"));
    }

    const langMenuLabel = $(".lang-menu");
    if (langMenuLabel) langMenuLabel.setAttribute("aria-label", t("lang.label"));

    const githubLink = $(".github-link");
    if (githubLink) {
      githubLink.setAttribute("aria-label", t("github.label"));
      githubLink.setAttribute("title", t("github.label"));
    }

    const modeSwitch = $(".mode-switch");
    if (modeSwitch) modeSwitch.setAttribute("aria-label", t("mode.label"));

    setLabel($('mdui-segmented-button[value="encrypt"]'), "mode.encrypt");
    setLabel($('mdui-segmented-button[value="decrypt"]'), "mode.decrypt");

    const panels = $(".workspace-panels");
    if (panels) panels.setAttribute("aria-label", t("workspace.panelsLabel"));

    const helpDialog = $(".help-dialog");
    if (helpDialog) helpDialog.setAttribute("headline", t("help.title"));

    const helpSection = $(".help-section");
    if (helpSection) {
      const title = helpSection.querySelector("h3");
      if (title) title.textContent = t("help.stepsTitle");
      const steps = helpSection.querySelectorAll("li");
      ["help.step1", "help.step2", "help.step3", "help.step4"].forEach((key, index) => {
        if (steps[index]) steps[index].textContent = t(key);
      });
    }

    setLabel($(".help-close"), "help.close");

    const noscript = $("noscript > div");
    if (noscript) noscript.textContent = t("noscript");
  }

  function applyUiTextTool(scope) {
    const heads = scope.querySelectorAll(".card-head");
    if (heads[0]) {
      const title = heads[0].querySelector("h2");
      const desc = heads[0].querySelector("p");
      if (title) title.textContent = t("tool.chooseTitle");
      if (desc) desc.textContent = t("tool.chooseDesc");
    }
    if (heads[1]) {
      const title = heads[1].querySelector("h2");
      const desc = heads[1].querySelector("p");
      if (title) title.textContent = t("tool.paramsTitle");
      if (desc) desc.textContent = t("tool.paramsDesc");
    }

    const drop = $(".drop", scope);
    if (drop) drop.setAttribute("aria-label", t("tool.dropLabel"));
    setText(scope, ".drop-title", "tool.dropTitle");

    const dropSub = $(".drop-sub", scope);
    if (dropSub) {
      dropSub.textContent = "";
      dropSub.append(t("tool.dropOr"));
      const link = document.createElement("span");
      link.className = "link";
      link.textContent = t("tool.dropChoose");
      dropSub.append(link, t("tool.dropPaste"));
    }

    setLabel($(".change-btn", scope), "tool.change");

    const keyField = $(".key-field", scope);
    if (keyField) keyField.setAttribute("label", t("field.key"));

    const keyHelper = $(".key-field [slot='helper']", scope);
    if (keyHelper) keyHelper.textContent = t("field.keyHelp");

    const keyDice = $(".key-dice", scope);
    if (keyDice) {
      keyDice.setAttribute("aria-label", t("field.keyRandom"));
      keyDice.setAttribute("title", t("field.keyRandomTitle"));
    }

    const countField = $(".count-field", scope);
    if (countField) {
      countField.setAttribute("label", t("field.count"));
      countField.setAttribute("aria-label", t("field.count"));
    }

    const countUnit = scope.querySelector(".count-suffix > span:first-child");
    if (countUnit) countUnit.textContent = t("field.countUnit");

    scope.querySelectorAll(".count-step").forEach((button) => {
      const step = Number(button.dataset.step);
      button.setAttribute("aria-label", t(step > 0 ? "field.countIncrease" : "field.countDecrease"));
    });

    const countHelper = $(".count-field [slot='helper']", scope);
    if (countHelper) countHelper.textContent = t("field.countHelp");

    setLabel($(".invert-check", scope), "field.invert");
    setLabel($(".embed-check", scope), "field.embed");
    setLabel($(".lossless-check", scope), "field.lossless");

    [
      [".invert-tip", "field.invertTip"],
      [".embed-tip", "field.embedTip"],
      [".lossless-tip", "field.losslessTip"]
    ].forEach(([selector, key]) => {
      const tip = $(selector, scope);
      if (tip) tip.setAttribute("content", t(key));
    });
    setText(scope, ".mode-note", "run.note");
    setText(scope, ".preview-head h2", "preview.title");

    const previewTools = $(".preview-tools", scope);
    if (previewTools) previewTools.setAttribute("aria-label", t("preview.controls"));

    const zoomOut = $(".zoom-out", scope);
    if (zoomOut) {
      zoomOut.setAttribute("aria-label", t("preview.zoomOutLabel"));
      const tip = zoomOut.closest("mdui-tooltip");
      if (tip) tip.setAttribute("content", t("preview.zoomOut"));
    }

    const zoomLevel = $(".zoom-level", scope);
    if (zoomLevel) {
      zoomLevel.setAttribute("aria-label", t("preview.zoomResetLabel"));
      const tip = zoomLevel.closest("mdui-tooltip");
      if (tip) tip.setAttribute("content", t("preview.zoomReset"));
    }

    const zoomIn = $(".zoom-in", scope);
    if (zoomIn) {
      zoomIn.setAttribute("aria-label", t("preview.zoomInLabel"));
      const tip = zoomIn.closest("mdui-tooltip");
      if (tip) tip.setAttribute("content", t("preview.zoomIn"));
    }

    const fullscreenBtn = $(".fullscreen-btn", scope);
    if (fullscreenBtn) {
      const active = fullscreenBtn.classList.contains("is-fullscreen");
      fullscreenBtn.setAttribute("aria-label", t(active ? "preview.exitFullscreenLabel" : "preview.fullscreenLabel"));
    }
    const fullscreenTip = $(".fullscreen-tip", scope);
    if (fullscreenTip) {
      const active = fullscreenBtn && fullscreenBtn.classList.contains("is-fullscreen");
      fullscreenTip.setAttribute("content", t(active ? "preview.exitFullscreen" : "preview.fullscreen"));
    }

    const emptyTitle = $(".empty-state div:nth-child(2)", scope);
    if (emptyTitle) emptyTitle.textContent = t("preview.empty");

    const previewImage = $(".preview-img", scope);
    if (previewImage) previewImage.setAttribute("alt", t("preview.alt"));

    const downloadButton = $(".download-btn", scope);
    if (downloadButton) {
      const icon = downloadButton.querySelector("mdui-icon");
      downloadButton.textContent = "";
      if (icon) downloadButton.appendChild(icon);
      downloadButton.append(t("preview.download"));
    }
  }

  function translateError(error) {
    if (error && error.code === "keyRange" && error.message) return error.message;
    const map = {
      gilbert: "error.gilbert",
      decode: "error.decode",
      exportPng: "error.exportPng",
      exportJpeg: "error.exportJpeg",
      noDimensions: "error.noDimensions",
      load: "error.load",
      preview: "error.preview",
      shiftZero: "error.shiftZero",
      process: "error.process",
      worker: "error.process"
    };
    return t(map[error && error.code] || "error.process");
  }

  class ToolController {
    constructor(host, mode) {
      this.host = host;
      this.mode = mode;
      this.file = null;
      this.sourceBuffer = null;
      this.workingBuffer = null;
      this.sourceW = 0;
      this.sourceH = 0;
      this.totalCount = 0;
      this.originalUrl = "";
      this.resultUrl = "";
      this.resultBlob = null;
      this.resultName = "";
      this.resultInfo = null;
      this.fileDisplayName = "";
      this.busy = false;
      this.workerUrl = new URL("src/workers/image-worker.js", document.baseURI).href;
      this.service = new ImageService({ workerUrl: this.workerUrl });

      this.uploader = new Uploader(host, {
        onFile: (file) => this.loadFile(file)
      });
      this.controls = new Controls(host, {
        i18n: { t },
        mode,
        onRun: () => this.run(),
        onRestore: () => this.restore(),
        onRandom: (key) => this.handleRandom(key)
      });
      this.preview = new Preview(host, {
        i18n: { t },
        onDownload: () => this.download()
      });

      this.controls.setFileReady(false);
      this.controls.setRestoreAvailable(false);
      this.preview.setDownloadEnabled(false);
      this.preview.setStageHint("preview.notProcessed");
    }

    async loadFile(file) {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        this.showError(t("error.chooseFile"));
        return;
      }

      try {
        const loaded = await this.service.load(file);
        let embedded = null;
        let embeddedStatus = "missing";
        if (this.mode === "decrypt" && window.GilbertIMG.imageMetadata) {
          try {
            const metadata = await window.GilbertIMG.imageMetadata.readDetailed(file);
            embeddedStatus = metadata.status;
            embedded = metadata.params;
            if (metadata.error) console.warn("未能读取图片中的混淆参数", metadata.error);
          } catch (error) {
            embeddedStatus = "invalid";
            console.warn("未能读取图片中的混淆参数", error);
          }
        }
        this.releaseResult();
        if (this.originalUrl) URL.revokeObjectURL(this.originalUrl);

        this.file = file;
        this.sourceW = loaded.width;
        this.sourceH = loaded.height;
        this.sourceBuffer = loaded.buffer;
        this.workingBuffer = loaded.buffer.slice(0);
        this.originalUrl = URL.createObjectURL(file);
        this.totalCount = 0;
        this.resultInfo = null;
        this.fileDisplayName = file.name || "";

        this.preview.showImage(this.originalUrl, { resetView: true, animate: true });
        this.preview.setMeta(
          `${this.sourceW} × ${this.sourceH}`,
          `${formatBytes(file.size)} · ${t("unit.originalFile")}`
        );
        let embeddedApplied = false;
        if (embedded && embedded.width === this.sourceW && embedded.height === this.sourceH) {
          embeddedApplied = this.controls.applyEmbeddedParams(embedded);
        }
        if (embeddedApplied) {
          this.preview.setStageHint("stage.loadedMetadata", { key: embedded.keyText, times: embedded.times });
        } else if (embedded && (embedded.width !== this.sourceW || embedded.height !== this.sourceH)) {
          this.preview.setStageHint("stage.metadataMismatch", {
            width: embedded.width,
            height: embedded.height
          });
        } else if (embeddedStatus === "invalid") {
          this.preview.setStageHint("stage.metadataInvalid");
        } else if (this.mode === "decrypt" && embeddedStatus === "missing") {
          this.preview.setStageHint("stage.metadataMissing");
        } else {
          this.preview.setStageHint("stage.loaded");
        }
        this.preview.setDownloadEnabled(false);

        this.controls.setFileReady(true);
        this.controls.setRestoreAvailable(false);

        this.uploader.showFile({
          url: this.originalUrl,
          name: this.displayName,
          meta: `${this.sourceW} × ${this.sourceH} · ${formatBytes(file.size)}`
        });
      } catch (error) {
        console.error(error);
        this.showError(translateError(error));
      }
    }

    get displayName() {
      return this.fileDisplayName || t("file.clipboard");
    }

    handleRandom(key) {
      if (this.preview.el.stageHint.classList.contains("is-error")) {
        this.preview.setStageHint("stage.randomKey", { key });
      }
    }

    async run() {
      if (this.busy) return;
      if (!this.file) {
        this.showError(t("error.chooseImage"));
        return;
      }

      let params;
      try {
        params = this.controls.readParams();
      } catch (error) {
        this.controls.el.keyField.focus();
        this.showError(error.message || t("error.params"));
        return;
      }

      const lossless = this.controls.isLossless();
      const invert = this.controls.isInvert();
      const total = this.totalCount + params.times;
      const embedMetadata = this.controls.isEmbedMetadata()
        ? { key: params.key, passes: total, width: this.sourceW, height: this.sourceH }
        : null;
      this.preview.setStageHint(this.mode === "encrypt" ? "stage.encrypting" : "stage.decrypting");
      this.busy = true;
      this.controls.setBusy(true);
      this.controls.setProgress(0);
      const startedAt = performance.now();
      let succeeded = false;

      try {
        await nextFrame();

        const result = await this.service.process({
          buffer: this.workingBuffer,
          width: this.sourceW,
          height: this.sourceH,
          mode: this.mode,
          key: params.key,
          times: params.times,
          invert,
          lossless,
          embedMetadata,
          onProgress: (progress) => this.controls.setProgress(progress)
        });

        this.workingBuffer = result.buffer;
        this.totalCount = total;
        await this.showResult(
          result.blob,
          this.sourceW,
          this.sourceH,
          params.times,
          this.totalCount,
          params.key,
          lossless,
          result.metadata
        );
        succeeded = true;
      } catch (error) {
        console.error(error);
        this.showError(translateError(error));
      } finally {
        if (succeeded) {
          const remaining = MIN_BUSY_MS - (performance.now() - startedAt);
          if (remaining > 0) {
            await new Promise((resolve) => setTimeout(resolve, remaining));
          }
        }
        this.busy = false;
        this.controls.setBusy(false);
      }
    }

    async showResult(blob, width, height, times, total, key, lossless, metadata = null) {
      this.releaseResult();

      const format = lossless ? "PNG" : "JPEG";
      const extension = lossless ? "png" : "jpg";
      this.resultBlob = blob;
      this.resultUrl = URL.createObjectURL(blob);
      this.resultName = `${this.mode === "encrypt" ? "scrambled" : "unscrambled"}-${width}x${height}-k${key}-x${total}.${extension}`;
      this.resultInfo = { width, height, times, total, key, format, size: blob.size, metadata };

      this.preview.showImage(this.resultUrl, { animate: false });
      await this.preview.waitForImage();
      this.preview.applyZoom(false);
      this.preview.animatePreview();
      this.preview.setMeta(`${width} × ${height}`, `${format} · ${formatBytes(blob.size)}`);
      this.renderResultMeta();
      this.preview.setDownloadEnabled(true);
      this.controls.setRestoreAvailable(this.totalCount > 0);
      this.controls.setFileReady(true);
    }

    renderResultMeta() {
      if (!this.resultInfo) return;
      const info = this.resultInfo;
      this.preview.setStageHint("stage.result", {
        times: countText(info.times),
        total: countText(info.total),
        key: info.key,
        format: info.format
      });
      const hasMetadataState = info.metadata && info.metadata.requested;
      const metadataNote = hasMetadataState
        ? ` · ${t(info.metadata.attached ? "metadata.saved" : "metadata.failed")}`
        : "";
      this.preview.setMeta(
        `${info.width} × ${info.height}`,
        `${info.format} · ${formatBytes(info.size)}${metadataNote}`,
        hasMetadataState
          ? t(info.metadata.attached ? "metadata.savedDetail" : "metadata.failedDetail")
          : ""
      );
    }

    restore() {
      if (!this.file || this.busy) return;
      this.workingBuffer = this.sourceBuffer.slice(0);
      this.totalCount = 0;
      this.releaseResult();
      this.preview.showImage(this.originalUrl, { resetView: false, animate: true });
      this.preview.setMeta(
        `${this.sourceW} × ${this.sourceH}`,
        `${formatBytes(this.file.size)} · ${t("unit.originalFile")}`
      );
      this.preview.setStageHint(this.mode === "encrypt" ? "stage.restoredOriginal" : "stage.restoredScrambled");
      this.preview.setDownloadEnabled(false);
      this.controls.setRestoreAvailable(false);
    }

    download() {
      if (!this.resultBlob || !this.resultUrl) {
        this.showError(t("error.result"));
        return;
      }
      const link = document.createElement("a");
      link.href = this.resultUrl;
      link.download = this.resultName;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }

    releaseResult() {
      if (this.resultUrl) {
        URL.revokeObjectURL(this.resultUrl);
        this.resultUrl = "";
      }
      this.resultBlob = null;
      this.resultInfo = null;
      this.preview.setDownloadEnabled(false);
    }

    showError(message) {
      this.preview.showError(message);
    }

    refreshLanguage() {
      applyUiTextTool(this.host);
      this.controls.refreshLanguage();
      this.preview.refreshLanguage();
      if (this.file) {
        this.uploader.setMeta(
          this.displayName,
          `${this.sourceW} × ${this.sourceH} · ${formatBytes(this.file.size)}`
        );
        if (this.resultInfo) this.renderResultMeta();
        else {
          this.preview.setMeta(
            `${this.sourceW} × ${this.sourceH}`,
            `${formatBytes(this.file.size)} · ${t("unit.originalFile")}`
          );
        }
      }
    }
  }

  const template = $("#tool-template");
  const hosts = {
    encrypt: $("#panel-encrypt"),
    decrypt: $("#panel-decrypt")
  };

  currentLang = detectLanguage();

  const tools = {};
  Object.keys(hosts).forEach((mode) => {
    const host = hosts[mode];
    host.appendChild(template.content.cloneNode(true));
    applyUiTextTool(host);
    tools[mode] = new ToolController(host, mode);
  });

  try {
    window.mdui.setColorScheme("#b3245c", { target: hosts.decrypt });
  } catch (error) {
    console.warn("解混淆区配色设置失败", error);
  }

  let activeMode = "encrypt";
  let modeInitialized = false;

  const modeSwitch = $(".mode-switch");
  const workspace = $(".workspace");
  const workspaceTitle = $(".workspace-title");
  const workspaceDesc = $(".workspace-desc");

  function setMode(mode, animate = true) {
    if (mode !== "encrypt" && mode !== "decrypt") return;
    activeMode = mode;

    hosts.encrypt.hidden = mode !== "encrypt";
    hosts.decrypt.hidden = mode !== "decrypt";
    workspace.dataset.mode = mode;

    if (modeInitialized && animate) replayAnimation(hosts[mode], "panel-enter");
    modeInitialized = true;

    if (modeSwitch.value !== mode) modeSwitch.value = mode;

    if (workspaceTitle) {
      workspaceTitle.textContent = t(mode === "encrypt" ? "workspace.encryptTitle" : "workspace.decryptTitle");
    }
    if (workspaceDesc) {
      workspaceDesc.textContent = t(mode === "encrypt" ? "workspace.encryptDesc" : "workspace.decryptDesc");
    }
  }

  modeSwitch.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest("mdui-segmented-button");
    if (!button || !modeSwitch.contains(button)) return;
    if (button.value === activeMode) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  modeSwitch.addEventListener("change", () => {
    const next = modeSwitch.value;
    if (next !== "encrypt" && next !== "decrypt") {
      modeSwitch.value = activeMode;
      const activeButton = modeSwitch.querySelector(`mdui-segmented-button[value="${activeMode}"]`);
      if (activeButton) activeButton.selected = true;
      return;
    }
    setMode(next);
  });
  setMode("encrypt");

  const langMenu = $(".lang-menu");

  function applyLanguage(lang, options = {}) {
    const next = normalizeLang(lang) || "zh-CN";
    currentLang = next;
    document.documentElement.lang = next;
    applyUiTextGlobal();
    Object.values(tools).forEach((tool) => tool.refreshLanguage());
    setMode(activeMode, false);
    syncThemeAttribute();
    if (langMenu) langMenu.value = next;

    if (options.persist !== false) storage.saveLanguage(next);
    if (options.updateUrl !== false) {
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", next);
        history.replaceState(null, "", url);
      } catch (error) {
      }
    }
  }

  if (langMenu) {
    langMenu.addEventListener("change", () => {
      const next = normalizeLang(langMenu.value);
      if (next) applyLanguage(next);
      else langMenu.value = currentLang;
    });
  }

  applyLanguage(currentLang, {
    persist: false,
    updateUrl: false
  });

  const helpDialog = $(".help-dialog");
  $(".help-open").addEventListener("click", () => {
    helpDialog.open = true;
  });
  $(".help-close").addEventListener("click", () => {
    helpDialog.open = false;
  });

  document.addEventListener("paste", (event) => {
    const items = event.clipboardData && event.clipboardData.items;
    if (!items) return;
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          tools[activeMode].loadFile(file);
        }
        break;
      }
    }
  });

  ["dragover", "drop"].forEach((type) => {
    document.addEventListener(type, (event) => {
      const target = event.target;
      if (target instanceof Element && !target.closest(".drop")) {
        event.preventDefault();
      } else if (!(target instanceof Element)) {
        event.preventDefault();
      }
    });
  });

  function syncThemeAttribute() {
    const theme = window.mdui.getTheme();
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = theme === "dark" || (theme === "auto" && prefersDark);
    root.dataset.theme = dark ? "dark" : "light";
    const toggle = $(".theme-toggle");
    if (toggle) toggle.setAttribute("aria-label", t(dark ? "theme.light" : "theme.dark"));
  }

  const savedTheme = storage.readTheme();
  if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "auto") {
    window.mdui.setTheme(savedTheme);
  }
  syncThemeAttribute();

  $(".theme-toggle").addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    window.mdui.setTheme(next);
    storage.saveTheme(next);
    syncThemeAttribute();
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (window.mdui.getTheme() === "auto") syncThemeAttribute();
  });

  try {
    window.mdui.setColorScheme("#4f1787");
  } catch (error) {
    console.warn("setColorScheme 不可用，使用默认配色", error);
  }

  function revealNow() {
    requestAnimationFrame(() => {
      [".app-bar", ".page-head", ".workspace-panels"].forEach((selector) => {
        document.querySelector(selector)?.classList.add("is-entering");
      });
    });
  }

  async function revealPage() {
    try {
      const tags = ["mdui-segmented-button-group", "mdui-segmented-button"];
      await Promise.allSettled(tags.map((tag) => customElements.whenDefined(tag)));

      const components = Array.from(document.querySelectorAll("*")).filter(
        (element) => element.tagName.startsWith("MDUI-")
          && element.updateComplete
          && typeof element.updateComplete.then === "function"
      );
      await Promise.allSettled(components.map((component) => component.updateComplete));

      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      await new Promise((resolve) => requestAnimationFrame(resolve));
    } catch (error) {
      console.warn("MDUI 组件初始化等待失败，直接启动页面动画", error);
    } finally {
      revealNow();
    }
  }

  window.setTimeout(revealNow, 3000);
  revealPage();
})();
