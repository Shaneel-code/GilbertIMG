(function (root) {
  "use strict";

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

  class Uploader {
    constructor(rootElement, options = {}) {
      this.root = rootElement;
      this.onFile = options.onFile || (() => {});
      this.el = {
        drop: rootElement.querySelector(".drop"),
        input: rootElement.querySelector('input[type="file"]'),
        fileRow: rootElement.querySelector(".file-row"),
        thumb: rootElement.querySelector(".file-thumb"),
        fileName: rootElement.querySelector(".file-name"),
        fileMeta: rootElement.querySelector(".file-meta"),
        changeBtn: rootElement.querySelector(".change-btn")
      };
      this.bindEvents();
    }

    bindEvents() {
      const { el } = this;

      el.drop.addEventListener("click", () => el.input.click());
      el.drop.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          el.input.click();
        }
      });

      el.input.addEventListener("change", () => {
        const file = el.input.files && el.input.files[0];
        if (file) this.onFile(file);
        el.input.value = "";
      });

      el.changeBtn.addEventListener("click", () => el.input.click());

      ["dragenter", "dragover"].forEach((type) => {
        el.drop.addEventListener(type, (event) => {
          event.preventDefault();
          event.stopPropagation();
          el.drop.classList.add("dragover");
        });
      });

      ["dragleave", "dragend"].forEach((type) => {
        el.drop.addEventListener(type, (event) => {
          event.preventDefault();
          el.drop.classList.remove("dragover");
        });
      });

      el.drop.addEventListener("drop", (event) => {
        event.preventDefault();
        event.stopPropagation();
        el.drop.classList.remove("dragover");
        const file = event.dataTransfer && event.dataTransfer.files[0];
        if (file) this.onFile(file);
      });
    }

    showFile({ url, name, meta }) {
      this.el.drop.hidden = true;
      this.el.fileRow.hidden = false;
      this.el.thumb.src = url;
      this.setMeta(name, meta);
      replayAnimation(this.el.fileRow, "is-in");
    }

    setMeta(name, meta) {
      this.el.fileName.textContent = name;
      this.el.fileMeta.textContent = meta;
    }
  }

  root.GilbertIMG = root.GilbertIMG || {};
  root.GilbertIMG.components = root.GilbertIMG.components || {};
  root.GilbertIMG.components.Uploader = Uploader;
})(typeof globalThis !== "undefined" ? globalThis : this);
