(function (root) {
  "use strict";

  const ZOOM_MIN = 0.25;
  const ZOOM_MAX = 4;
  const ZOOM_STEP = 0.25;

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

  class Preview {
    constructor(rootElement, options = {}) {
      this.root = rootElement;
      this.i18n = options.i18n;
      this.onDownload = options.onDownload || (() => {});
      this.hasImage = false;
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.panning = null;
      this.pointers = new Map();
      this.pinch = null;
      this.lastTap = null;
      this.suppressDblclickUntil = 0;
      this.wheelFrame = 0;
      this.wheelDelta = 0;
      this.wheelPoint = null;
      this.stageState = { key: "preview.notProcessed", vars: {}, error: false };

      this.el = {
        previewImg: rootElement.querySelector(".preview-img"),
        previewCanvas: rootElement.querySelector(".preview-canvas"),
        previewCard: rootElement.querySelector(".preview-card"),
        previewStage: rootElement.querySelector(".preview-stage"),
        emptyState: rootElement.querySelector(".empty-state"),
        zoomOut: rootElement.querySelector(".zoom-out"),
        zoomIn: rootElement.querySelector(".zoom-in"),
        zoomLevel: rootElement.querySelector(".zoom-level"),
        fullscreenBtn: rootElement.querySelector(".fullscreen-btn"),
        fullscreenTip: rootElement.querySelector(".fullscreen-tip"),
        stageHint: rootElement.querySelector(".stage-hint"),
        dim: rootElement.querySelector(".dim"),
        size: rootElement.querySelector(".size"),
        downloadBtn: rootElement.querySelector(".download-btn")
      };

      this.bindEvents();
      this.applyZoom(false);
      this.syncPreviewTools();
      this.renderStageHint();
    }

    bindEvents() {
      const { el } = this;

      el.zoomOut.addEventListener("click", () => this.setZoom(this.zoom - ZOOM_STEP));
      el.zoomIn.addEventListener("click", () => this.setZoom(this.zoom + ZOOM_STEP));
      el.zoomLevel.addEventListener("click", () => this.resetZoom());
      el.fullscreenBtn.addEventListener("click", () => this.toggleFullscreen());
      el.downloadBtn.addEventListener("click", () => this.onDownload());

      el.previewStage.addEventListener("pointerdown", (event) => this.startPan(event));
      el.previewStage.addEventListener("pointermove", (event) => this.movePan(event));
      el.previewStage.addEventListener("pointerup", (event) => this.endPan(event));
      el.previewStage.addEventListener("pointercancel", (event) => this.endPan(event));
      el.previewStage.addEventListener("dblclick", (event) => {
        if (!this.hasImage || performance.now() < this.suppressDblclickUntil) return;
        this.toggleZoomAt(event.clientX, event.clientY);
      });
      el.previewStage.addEventListener("wheel", (event) => this.onPreviewWheel(event), { passive: false });
      document.addEventListener("fullscreenchange", () => this.syncFullscreen());
    }

    setHasImage(value) {
      this.hasImage = Boolean(value);
      this.el.previewStage.classList.toggle("is-gesturable", this.hasImage);
      this.syncPreviewTools();
    }

    setStageHint(key, vars = {}) {
      this.stageState = { key, vars, error: false };
      this.renderStageHint();
    }

    renderStageHint() {
      const state = this.stageState;
      const text = state.key ? this.i18n.t(state.key, state.vars) : String(state.text || this.i18n.t("error.process"));
      this.el.stageHint.textContent = text;
      this.el.stageHint.classList.toggle("is-error", Boolean(state.error));
      if (state.error) this.el.stageHint.title = text;
      else this.el.stageHint.removeAttribute("title");
    }

    showError(message) {
      const text = String(message || this.i18n.t("error.process")).trim() || this.i18n.t("error.process");
      this.stageState = { key: null, text, error: true };
      this.renderStageHint();
    }

    setMeta(dim, size) {
      this.el.dim.textContent = dim;
      this.el.size.textContent = size;
    }

    setDownloadEnabled(value) {
      this.el.downloadBtn.disabled = !value;
    }

    async waitForImage() {
      const image = this.el.previewImg;
      if (!image.complete) {
        await new Promise((resolve, reject) => {
          const onLoad = () => {
            image.removeEventListener("load", onLoad);
            image.removeEventListener("error", onError);
            resolve();
          };
          const onError = () => {
            image.removeEventListener("load", onLoad);
            image.removeEventListener("error", onError);
            reject(new Error(this.i18n.t("error.preview")));
          };
          image.addEventListener("load", onLoad);
          image.addEventListener("error", onError);
        });
      }

      if (!image.naturalWidth) throw new Error(this.i18n.t("error.preview"));

      if (typeof image.decode === "function") {
        try {
          await image.decode();
        } catch (error) {
        }
      }
    }

    animatePreview() {
      const image = this.el.previewImg;
      const start = () => replayAnimation(image, "is-in");
      if (image.complete && image.naturalWidth > 0) start();
      else image.addEventListener("load", start, { once: true });
    }

    showImage(url, options = {}) {
      if (options.resetView) this.resetView(false);
      this.el.previewImg.src = url;
      this.el.previewImg.hidden = false;
      this.el.emptyState.hidden = true;
      this.setHasImage(true);
      this.applyZoom(false);
      if (options.animate !== false) this.animatePreview();
      this.syncPreviewTools();
    }

    syncPreviewTools() {
      const ready = this.hasImage && Boolean(this.el.previewImg.src) && !this.el.previewImg.hidden;
      this.el.zoomLevel.textContent = `${Math.round(this.zoom * 100)}%`;
      this.el.zoomLevel.disabled = !ready;
      this.el.zoomOut.disabled = !ready || this.zoom <= ZOOM_MIN + 0.001;
      this.el.zoomIn.disabled = !ready || this.zoom >= ZOOM_MAX - 0.001;
      this.el.fullscreenBtn.disabled = !ready;
    }

    applyZoom(animated = true) {
      const stage = this.el.previewStage;
      const canvas = this.el.previewCanvas;
      if (!stage || !canvas) return;

      const style = getComputedStyle(stage);
      const pad = parseFloat(style.getPropertyValue("--stage-pad")) || 20;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        this.syncPreviewTools();
        return;
      }
      const availableW = Math.max(0, rect.width - pad * 2);
      const availableH = Math.max(0, rect.height - pad * 2);
      const imageW = this.el.previewImg.offsetWidth || 0;
      const imageH = this.el.previewImg.offsetHeight || 0;
      const maxX = Math.max(0, (imageW * this.zoom - availableW) / 2);
      const maxY = Math.max(0, (imageH * this.zoom - availableH) / 2);

      this.panX = Math.min(maxX, Math.max(-maxX, this.panX));
      this.panY = Math.min(maxY, Math.max(-maxY, this.panY));

      canvas.style.setProperty("--preview-zoom", this.zoom.toFixed(3));
      canvas.style.setProperty("--preview-pan-x", `${this.panX.toFixed(1)}px`);
      canvas.style.setProperty("--preview-pan-y", `${this.panY.toFixed(1)}px`);
      canvas.classList.toggle("no-transition", !animated);
      if (!animated) {
        canvas.classList.remove("is-wheel-zooming");
        if (!this.panning && !this.pinch) {
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!this.panning && !this.pinch) canvas.classList.remove("no-transition");
          }));
        }
      }

      stage.classList.toggle("is-gesturable", this.hasImage);
      stage.classList.toggle("is-zoomed", this.zoom > 1.001 && this.hasImage);
      this.syncPreviewTools();
    }

    setZoomMotion(animated = true, wheel = false) {
      const canvas = this.el.previewCanvas;
      if (!canvas) return;
      canvas.classList.toggle("is-wheel-zooming", Boolean(animated && wheel));
    }

    setZoom(next) {
      if (!this.hasImage) return;
      const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));
      const rounded = Math.round(clamped / ZOOM_STEP) * ZOOM_STEP;
      if (Math.abs(rounded - this.zoom) < 0.001) return;
      this.setZoomMotion(true);
      this.zoom = rounded;
      this.applyZoom();
    }

    resetView(animated = true) {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.applyZoom(animated);
    }

    resetZoom() {
      if (!this.hasImage) return;
      this.setZoomMotion(true);
      this.resetView(true);
    }

    onPreviewWheel(event) {
      if (!this.hasImage) return;
      if (event.target instanceof Element && event.target.closest(".preview-tools")) return;
      event.preventDefault();

      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
      this.wheelDelta += event.deltaY * scale;
      this.wheelPoint = { x: event.clientX, y: event.clientY };

      if (this.wheelFrame) return;
      this.wheelFrame = requestAnimationFrame(() => {
        this.wheelFrame = 0;
        const delta = this.wheelDelta;
        const point = this.wheelPoint;
        this.wheelDelta = 0;
        if (!this.hasImage || !delta || !point) return;

        this.lastTap = null;
        const factor = Math.exp(-Math.max(-240, Math.min(240, delta)) * 0.0015);
        this.zoomAt(this.zoom * factor, point.x, point.y, true, true);
      });
    }

    startPan(event) {
      if (!this.hasImage || event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest(".preview-tools")) return;

      if (event.pointerType === "touch") {
        this.pointers.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
          startX: event.clientX,
          startY: event.clientY,
          time: performance.now()
        });

        if (this.pointers.size === 2) {
          this.pointers.forEach((point, id) => {
            try {
              this.el.previewStage.setPointerCapture(id);
            } catch (error) {
            }
          });
          this.beginPinch();
          event.preventDefault();
          return;
        }

        if (this.pinch) {
          event.preventDefault();
          return;
        }
      }

      if (this.zoom <= 1.001) return;

      this.panning = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        time: performance.now(),
        panX: this.panX,
        panY: this.panY
      };
      this.el.previewStage.classList.add("is-panning");
      this.el.previewCanvas.classList.add("no-transition");
      try {
        this.el.previewStage.setPointerCapture(event.pointerId);
      } catch (error) {
      }
      event.preventDefault();
    }

    movePan(event) {
      if (event.pointerType === "touch" && this.pointers.has(event.pointerId)) {
        const point = this.pointers.get(event.pointerId);
        point.x = event.clientX;
        point.y = event.clientY;
        if (this.pinch) {
          this.movePinch();
          event.preventDefault();
          return;
        }
      }

      if (!this.panning || event.pointerId !== this.panning.id) return;
      this.panX = this.panning.panX + event.clientX - this.panning.x;
      this.panY = this.panning.panY + event.clientY - this.panning.y;
      this.applyZoom(false);
    }

    endPan(event) {
      if (event && event.pointerType === "touch") {
        const point = this.pointers.get(event.pointerId);
        this.pointers.delete(event.pointerId);

        if (this.pinch) {
          this.endPinch();
          if (event.cancelable) event.preventDefault();
          return;
        }

        if (point && this.isTap(point, event)) {
          this.handleTap(event);
        }
      }

      if (!this.panning || (event && event.pointerId !== this.panning.id)) return;
      if (event && event.pointerType !== "touch" && this.isTap(this.panning, event)) this.handleTap(event);
      this.panning = null;
      this.el.previewStage.classList.remove("is-panning");
      this.el.previewCanvas.classList.remove("no-transition");
      this.applyZoom();
    }

    beginPinch() {
      const points = [...this.pointers.values()];
      if (points.length < 2) return;

      const a = points[0];
      const b = points[1];
      const rect = this.el.previewStage.getBoundingClientRect();
      this.pinch = {
        distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        zoom: this.zoom,
        panX: this.panX,
        panY: this.panY,
        focalX: (a.x + b.x) / 2 - rect.left - rect.width / 2,
        focalY: (a.y + b.y) / 2 - rect.top - rect.height / 2
      };
      this.panning = null;
      this.lastTap = null;
      this.el.previewStage.classList.remove("is-panning");
      this.el.previewStage.classList.add("is-gesturing");
      this.el.previewCanvas.classList.add("no-transition");
    }

    movePinch() {
      if (!this.pinch) return;
      const points = [...this.pointers.values()];
      if (points.length < 2) return;

      const a = points[0];
      const b = points[1];
      const rect = this.el.previewStage.getBoundingClientRect();
      const distance = Math.hypot(b.x - a.x, b.y - a.y);
      const nextZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, this.pinch.zoom * distance / this.pinch.distance));
      const focalX = (a.x + b.x) / 2 - rect.left - rect.width / 2;
      const focalY = (a.y + b.y) / 2 - rect.top - rect.height / 2;
      const contentX = (this.pinch.focalX - this.pinch.panX) / this.pinch.zoom;
      const contentY = (this.pinch.focalY - this.pinch.panY) / this.pinch.zoom;

      this.zoom = nextZoom;
      this.panX = focalX - contentX * nextZoom;
      this.panY = focalY - contentY * nextZoom;
      this.applyZoom(false);
    }

    endPinch() {
      this.pinch = null;
      this.el.previewStage.classList.remove("is-gesturing");
      this.el.previewCanvas.classList.remove("no-transition");
      this.applyZoom();
    }

    isTap(point, event) {
      return performance.now() - point.time < 280
        && Math.hypot(event.clientX - point.startX, event.clientY - point.startY) < 8;
    }

    handleTap(event) {
      const now = performance.now();
      const last = this.lastTap;
      if (last && now - last.time < 320
        && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 24) {
        this.lastTap = null;
        this.suppressDblclickUntil = now + 600;
        this.toggleZoomAt(event.clientX, event.clientY);
        return;
      }
      this.lastTap = { x: event.clientX, y: event.clientY, time: now };
    }

    toggleZoomAt(clientX, clientY) {
      if (!this.hasImage) return;
      this.zoomAt(this.zoom > 1.001 ? 1 : 2, clientX, clientY);
    }

    zoomAt(next, clientX, clientY, animated = true, wheel = false) {
      if (!this.hasImage) return;
      const rect = this.el.previewStage.getBoundingClientRect();
      const focalX = clientX - rect.left - rect.width / 2;
      const focalY = clientY - rect.top - rect.height / 2;
      const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));
      const ratio = clamped / this.zoom;

      this.setZoomMotion(animated, wheel);
      this.panX = focalX - (focalX - this.panX) * ratio;
      this.panY = focalY - (focalY - this.panY) * ratio;
      this.zoom = clamped;
      this.applyZoom(animated);
    }

    async toggleFullscreen() {
      if (!this.hasImage) return;
      const card = this.el.previewCard;

      try {
        if (document.fullscreenElement === card) {
          const stage = this.el.previewStage;
          card.classList.add("is-fullscreen-exiting");
          const duration = parseFloat(getComputedStyle(stage).animationDuration) * 1000;
          await new Promise((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              stage.removeEventListener("animationend", onEnd);
              resolve();
            };
            const onEnd = (event) => {
              if (event.target === stage && event.animationName === "fullscreen-out") finish();
            };
            stage.addEventListener("animationend", onEnd);
            window.setTimeout(finish, Number.isFinite(duration) ? duration + 50 : 250);
          });
          if (document.fullscreenElement === card) await document.exitFullscreen();
        } else {
          if (document.fullscreenElement) await document.exitFullscreen();
          await card.requestFullscreen({ navigationUI: "hide" });
        }
      } catch (error) {
        card.classList.remove("is-fullscreen-exiting");
        this.showError(this.i18n.t("error.fullscreen"));
      }
    }

    syncFullscreen() {
      if (!this.el.previewCard) return;
      const active = document.fullscreenElement === this.el.previewCard;
      this.el.previewCard.classList.toggle("is-fullscreen", active);
      this.el.fullscreenBtn.classList.toggle("is-fullscreen", active);
      this.el.fullscreenBtn.setAttribute("aria-label", this.i18n.t(active ? "preview.exitFullscreenLabel" : "preview.fullscreenLabel"));
      if (this.el.fullscreenTip) {
        this.el.fullscreenTip.setAttribute("content", this.i18n.t(active ? "preview.exitFullscreen" : "preview.fullscreen"));
      }
      if (!active) this.el.previewCard.classList.remove("is-fullscreen-exiting");
      requestAnimationFrame(() => this.applyZoom(false));
    }

    refreshLanguage() {
      this.renderStageHint();
      this.syncFullscreen();
      this.syncPreviewTools();
    }
  }

  root.GilbertIMG = root.GilbertIMG || {};
  root.GilbertIMG.components = root.GilbertIMG.components || {};
  root.GilbertIMG.components.Preview = Preview;
  root.GilbertIMG.components.PREVIEW_LIMITS = { ZOOM_MIN, ZOOM_MAX, ZOOM_STEP };
})(typeof globalThis !== "undefined" ? globalThis : this);
