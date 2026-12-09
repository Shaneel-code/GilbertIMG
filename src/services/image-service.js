(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilbertIMG = root.GilbertIMG || {};
    root.GilbertIMG.imageService = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const root = typeof globalThis !== "undefined" ? globalThis : this;

  function nextFrame() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });
  }

  class ImageService {
    constructor(options = {}) {
      this.workerUrl = options.workerUrl || "src/workers/image-worker.js";
      this.worker = null;
      this.workerDisabled = false;
      this.sequence = 0;
      this.pending = new Map();
      this.positionCache = null;
    }

    async load(file) {
      return root.GilbertIMG.imageCodec.fileToImageData(file);
    }

    getPositions(width, height) {
      if (this.positionCache && this.positionCache.width === width && this.positionCache.height === height) {
        return this.positionCache.positions;
      }
      const positions = root.GilbertIMG.gilbert.buildGilbertOrder(width, height);
      this.positionCache = { width, height, positions };
      return positions;
    }

    ensureWorker() {
      if (this.workerDisabled || typeof Worker === "undefined") {
        const error = new Error("Web Worker is unavailable");
        error.code = "worker";
        throw error;
      }
      if (this.worker) return this.worker;

      try {
        this.worker = new Worker(this.workerUrl);
      } catch (error) {
        this.workerDisabled = true;
        const workerError = new Error("Web Worker failed to start");
        workerError.code = "worker";
        throw workerError;
      }

      this.worker.addEventListener("message", (event) => {
        const { id, type } = event.data || {};
        const request = this.pending.get(id);
        if (!request) return;
        if (type === "progress") {
          if (request.onProgress) request.onProgress(event.data.progress);
          return;
        }
        this.pending.delete(id);
        if (type === "done") {
          request.resolve(event.data);
        } else {
          const error = new Error(event.data.message || "Image processing failed");
          error.code = event.data.code || "process";
          request.reject(error);
        }
      });

      this.worker.addEventListener("error", () => {
        this.workerDisabled = true;
        const error = new Error("Web Worker failed");
        error.code = "worker";
        for (const request of this.pending.values()) request.reject(error);
        this.pending.clear();
        this.worker = null;
      });

      return this.worker;
    }

    processWithWorker(options) {
      const worker = this.ensureWorker();
      const id = ++this.sequence;
      const buffer = options.buffer instanceof ArrayBuffer
        ? options.buffer.slice(0)
        : options.buffer.buffer.slice(0);

      return new Promise((resolve, reject) => {
        this.pending.set(id, {
          resolve,
          reject,
          onProgress: options.onProgress
        });

        try {
          worker.postMessage({
            id,
            buffer,
            width: options.width,
            height: options.height,
            mode: options.mode,
            key: options.key,
            times: options.times,
            invert: options.invert,
            lossless: options.lossless
          }, [buffer]);
        } catch (error) {
          this.pending.delete(id);
          this.workerDisabled = true;
          const workerError = new Error("Web Worker message failed");
          workerError.code = "worker";
          reject(workerError);
        }
      });
    }

    async processInMainThread(options) {
      const { width, height, mode, key, times, invert, lossless } = options;
      const total = width * height;
      const { shift } = root.GilbertIMG.permutation.computeShift(total, key, times);
      const sourceBuffer = options.buffer instanceof ArrayBuffer
        ? options.buffer
        : options.buffer.buffer;
      const source = new Uint8ClampedArray(sourceBuffer);
      const targetBuffer = new ArrayBuffer(sourceBuffer.byteLength);
      const target = new Uint8ClampedArray(targetBuffer);
      const positions = this.getPositions(width, height);

      await root.GilbertIMG.permutation.permuteImageData(
        source,
        target,
        positions,
        shift,
        mode === "encrypt",
        {
          onProgress: options.onProgress,
          yieldTo: nextFrame
        }
      );

      if (invert) {
        root.GilbertIMG.color.invertImageData(target);
      }

      const blob = await root.GilbertIMG.imageCodec.bufferToBlob(
        targetBuffer,
        width,
        height,
        lossless ? "image/png" : "image/jpeg"
      );

      return { buffer: targetBuffer, blob, width, height, shift, total };
    }

    async process(options) {
      let result = null;

      if (!this.workerDisabled) {
        try {
          result = await this.processWithWorker(options);
        } catch (error) {
          if (error.code !== "worker" && error.code !== "process") {
            throw error;
          }
          console.warn("图片处理 Worker 不可用，回退到主线程", error);
          this.workerDisabled = true;
        }
      }

      if (!result) result = await this.processInMainThread(options);

      result.metadata = {
        requested: Boolean(options.embedMetadata),
        attached: false
      };

      if (options.embedMetadata) {
        if (!root.GilbertIMG.imageMetadata) {
          const error = new Error("Image metadata module is unavailable");
          result.metadata.error = error;
          result.metadataError = error;
          console.warn("混淆参数未能写入图片", error);
        } else {
          try {
            const attached = await root.GilbertIMG.imageMetadata.attach(
              result.blob,
              options.embedMetadata
            );
            const verified = await root.GilbertIMG.imageMetadata.read(attached);
            if (!verified) throw new Error("Image metadata verification failed");
            result.blob = attached;
            result.metadata.attached = true;
          } catch (error) {
            console.warn("混淆参数未能写入图片", error);
            result.metadata.error = error;
            result.metadataError = error;
          }
        }
      }

      return result;
    }
  }

  return { ImageService, nextFrame };
});
