(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilbertIMG = root.GilbertIMG || {};
    root.GilbertIMG.imageCodec = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function createCanvas(width, height) {
    if (typeof OffscreenCanvas !== "undefined") {
      return new OffscreenCanvas(width, height);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  async function decodeImage(file) {
    if (typeof createImageBitmap === "function") {
      try {
        return await createImageBitmap(file);
      } catch (error) {
      }
    }

    if (typeof Image === "undefined" || typeof document === "undefined") {
      const error = new Error("Image decoding is unavailable");
      error.code = "decode";
      throw error;
    }

    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        const error = new Error("Image decoding failed");
        error.code = "decode";
        reject(error);
      };
      image.src = url;
    });
  }

  function drawImageToCanvas(image, width, height) {
    const canvas = createCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return canvas;
  }

  function readCanvas(canvas) {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    return context.getImageData(0, 0, canvas.width, canvas.height);
  }

  function imageDataFromBuffer(buffer, width, height) {
    const pixels = new Uint8ClampedArray(buffer);
    if (typeof ImageData === "function") {
      return new ImageData(pixels, width, height);
    }
    const canvas = createCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const imageData = context.createImageData(width, height);
    imageData.data.set(pixels);
    return imageData;
  }

  function canvasToBlob(canvas, type) {
    let source = canvas;

    if (type === "image/jpeg") {
      source = createCanvas(canvas.width, canvas.height);
      const context = source.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, source.width, source.height);
      context.drawImage(canvas, 0, 0);
    }

    if (typeof source.convertToBlob === "function") {
      return source.convertToBlob({
        type,
        quality: type === "image/jpeg" ? 1 : undefined
      });
    }

    return new Promise((resolve, reject) => {
      source.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          const error = new Error("Image export failed");
          error.code = type === "image/png" ? "exportPng" : "exportJpeg";
          reject(error);
        }
      }, type, type === "image/jpeg" ? 1 : undefined);
    });
  }

  async function fileToImageData(file) {
    const image = await decodeImage(file);
    const width = image.width || image.naturalWidth || 0;
    const height = image.height || image.naturalHeight || 0;

    if (!width || !height) {
      const error = new Error("Image dimensions are unavailable");
      error.code = "noDimensions";
      throw error;
    }

    const canvas = drawImageToCanvas(image, width, height);
    const data = readCanvas(canvas);
    if (typeof image.close === "function") image.close();
    return { width, height, buffer: data.data.buffer };
  }

  async function bufferToBlob(buffer, width, height, type) {
    const imageData = imageDataFromBuffer(buffer, width, height);
    const canvas = createCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.putImageData(imageData, 0, 0);
    return canvasToBlob(canvas, type);
  }

  return {
    createCanvas,
    decodeImage,
    drawImageToCanvas,
    readCanvas,
    imageDataFromBuffer,
    canvasToBlob,
    fileToImageData,
    bufferToBlob
  };
});
