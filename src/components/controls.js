(function (root) {
  "use strict";

  const KEY_LIMIT = 1.618;
  const KEY_MIN = 0.001;
  const KEY_MAX = 1.617;
  const KEY_RANDOM_STEPS = Math.round((KEY_MAX - KEY_MIN) * 1000) + 1;
  const TIMES_MIN = 1;
  const TIMES_MAX = 999999;

  function clampInt(value, min, max, fallback) {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, number));
  }

  class Controls {
    constructor(rootElement, options = {}) {
      this.root = rootElement;
      this.i18n = options.i18n;
      this.onRun = options.onRun || (() => {});
      this.onRestore = options.onRestore || (() => {});
      this.onRandom = options.onRandom || (() => {});
      this.mode = options.mode || "encrypt";
      this.busy = false;
      this.fileReady = false;
      this.restoreAvailable = false;
      this.lastProgress = 0;

      this.el = {
        keyField: rootElement.querySelector(".key-field"),
        keyDice: rootElement.querySelector(".key-dice"),
        countField: rootElement.querySelector(".count-field"),
        countSteps: Array.from(rootElement.querySelectorAll(".count-step")),
        invert: rootElement.querySelector(".invert-check"),
        embed: rootElement.querySelector(".embed-check"),
        lossless: rootElement.querySelector(".lossless-check"),
        runBtn: rootElement.querySelector(".run-btn"),
        runLabel: rootElement.querySelector(".run-label"),
        runProgress: rootElement.querySelector(".run-progress"),
        restoreBtn: rootElement.querySelector(".restore-btn"),
        iconLock: rootElement.querySelector(".icon-lock"),
        iconUnlock: rootElement.querySelector(".icon-unlock")
      };

      this.bindEvents();
      this.updateStepperState();
      this.applyMode();
    }

    bindEvents() {
      const { el } = this;

      el.countField.addEventListener("input", () => {
        this.updateStepperState();
      });

      el.countField.addEventListener("change", () => {
        const value = clampInt(el.countField.value, TIMES_MIN, TIMES_MAX, 1);
        el.countField.value = String(value);
        this.updateStepperState();
      });

      el.countSteps.forEach((button) => {
        button.addEventListener("click", () => {
          if (this.busy) return;
          this.bumpCount(Number(button.dataset.step) || 0);
        });
      });

      el.keyDice.addEventListener("click", () => this.randomizeKey());
      el.keyDice.addEventListener("animationend", (event) => {
        if (event.animationName === "dice-roll") {
          el.keyDice.classList.remove("is-rolling");
        }
      });

      el.runBtn.addEventListener("click", () => this.onRun());
      el.restoreBtn.addEventListener("click", () => this.onRestore());
    }

    setMode(mode) {
      this.mode = mode;
      this.applyMode();
    }

    applyMode() {
      const isEncrypt = this.mode === "encrypt";
      const { t } = this.i18n;
      this.root.dataset.mode = this.mode;
      this.el.runLabel.textContent = this.busy
        ? t(isEncrypt ? "run.busyEncrypt" : "run.busyDecrypt")
        : t(isEncrypt ? "run.startEncrypt" : "run.startDecrypt");
      this.el.restoreBtn.textContent = t(isEncrypt ? "run.restoreOriginal" : "run.restoreLoaded");
      this.el.iconLock.hidden = this.busy || !isEncrypt;
      this.el.iconUnlock.hidden = this.busy || isEncrypt;
      this.el.runProgress.hidden = !this.busy;
      this.el.keyDice.disabled = this.busy || !isEncrypt;
      this.el.keyDice.title = isEncrypt ? t("app.random") : t("app.diceDecrypt");
      this.updateDisabled();
    }

    updateDisabled() {
      const { el } = this;
      el.runBtn.disabled = this.busy || !this.fileReady;
      el.keyField.disabled = this.busy;
      el.keyDice.disabled = this.busy || this.mode !== "encrypt";
      el.countField.disabled = this.busy;
      el.invert.disabled = this.busy;
      el.embed.disabled = this.busy || this.mode !== "encrypt";
      el.lossless.disabled = this.busy;
      el.restoreBtn.disabled = this.busy || !this.restoreAvailable;
      this.updateStepperState();
    }

    updateStepperState() {
      const value = clampInt(this.el.countField.value, TIMES_MIN, TIMES_MAX, 1);
      this.el.countSteps.forEach((button) => {
        const step = Number(button.dataset.step);
        button.disabled = this.busy || (step > 0 ? value >= TIMES_MAX : value <= TIMES_MIN);
      });
    }

    setFileReady(value) {
      this.fileReady = Boolean(value);
      this.updateDisabled();
    }

    setRestoreAvailable(value) {
      this.restoreAvailable = Boolean(value);
      this.updateDisabled();
    }

    setBusy(busy) {
      this.busy = Boolean(busy);
      this.root.classList.toggle("is-busy", this.busy);
      if (this.busy) this.el.runBtn.setAttribute("aria-busy", "true");
      else this.el.runBtn.removeAttribute("aria-busy");
      this.applyMode();
    }

    setProgress(percent) {
      const { t } = this.i18n;
      const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
      this.lastProgress = value;
      this.el.runProgress.value = value;
      this.el.runLabel.textContent = t(
        this.mode === "encrypt" ? "run.progressEncrypt" : "run.progressDecrypt",
        { value }
      );
    }

    isInvert() {
      return Boolean(this.el.invert.checked);
    }

    isEmbedMetadata() {
      return this.mode === "encrypt" && Boolean(this.el.embed.checked);
    }

    isLossless() {
      return Boolean(this.el.lossless.checked);
    }

    applyEmbeddedParams(params = {}) {
      const keyText = String(params.keyText || params.key || "");
      const key = Number(keyText);
      const times = Number(params.times);

      if (!keyText || !Number.isFinite(key) || key <= 0 || key >= KEY_LIMIT) return false;
      if (!Number.isInteger(times) || times < TIMES_MIN || times > TIMES_MAX) return false;

      this.el.keyField.value = keyText;
      this.el.countField.value = String(times);
      this.updateStepperState();
      return true;
    }

    readParams() {
      const key = Number(this.el.keyField.value);
      if (!Number.isFinite(key) || key <= 0 || key >= KEY_LIMIT) {
        const error = new Error(this.i18n.t("error.keyRange", { limit: KEY_LIMIT }));
        error.code = "keyRange";
        error.limit = KEY_LIMIT;
        throw error;
      }
      const times = clampInt(this.el.countField.value, TIMES_MIN, TIMES_MAX, 1);
      this.el.countField.value = String(times);
      this.updateStepperState();
      return { key, times };
    }

    randomizeKey() {
      if (this.busy || this.mode === "decrypt") return;

      const index = Math.floor(Math.random() * KEY_RANDOM_STEPS);
      const text = (KEY_MIN + index / 1000).toFixed(3);
      this.el.keyField.value = text;

      const dice = this.el.keyDice;
      dice.classList.remove("is-rolling");
      void dice.offsetWidth;
      dice.classList.add("is-rolling");
      this.onRandom(text);
    }

    bumpCount(delta) {
      const current = clampInt(this.el.countField.value, TIMES_MIN, TIMES_MAX, 1);
      const next = Math.min(TIMES_MAX, Math.max(TIMES_MIN, current + delta));
      if (next === current) return;
      this.el.countField.value = String(next);
      this.updateStepperState();
    }

    refreshLanguage() {
      this.applyMode();
      if (this.busy) this.setProgress(this.lastProgress);
      this.el.countSteps.forEach((button) => {
        const step = Number(button.dataset.step);
        button.setAttribute("aria-label", this.i18n.t(step > 0 ? "field.countIncrease" : "field.countDecrease"));
      });
    }
  }

  root.GilbertIMG = root.GilbertIMG || {};
  root.GilbertIMG.components = root.GilbertIMG.components || {};
  root.GilbertIMG.components.Controls = Controls;
  root.GilbertIMG.components.CONTROL_LIMITS = { KEY_LIMIT, TIMES_MIN, TIMES_MAX };
})(typeof globalThis !== "undefined" ? globalThis : this);
