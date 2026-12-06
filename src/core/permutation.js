(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilbertIMG = root.GilbertIMG || {};
    root.GilbertIMG.permutation = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const GOLDEN = (Math.sqrt(5) - 1) / 2;
  const CHUNK_PIXELS = 200000;

  function normalizeShift(shift, total) {
    if (!total) return 0;
    return ((shift % total) + total) % total;
  }

  function computeShift(total, key, times) {
    const offset = Math.round(GOLDEN * total * key);
    if (offset % total === 0) {
      const error = new Error("Shift is zero");
      error.code = "shiftZero";
      throw error;
    }
    return {
      offset,
      shift: (offset * times) % total
    };
  }

  async function permuteImageData(source, target, positions, shift, encrypting, options = {}) {
    const total = positions.length;
    const normalized = normalizeShift(shift, total);

    if (normalized === 0) {
      if (options.onProgress) options.onProgress(100);
      return 0;
    }

    for (let start = 0; start < total; start += CHUNK_PIXELS) {
      const end = Math.min(start + CHUNK_PIXELS, total);

      if (encrypting) {
        for (let i = start; i < end; i++) {
          let j = i + normalized;
          if (j >= total) j -= total;
          const from = positions[i] << 2;
          const to = positions[j] << 2;
          target[to] = source[from];
          target[to + 1] = source[from + 1];
          target[to + 2] = source[from + 2];
          target[to + 3] = source[from + 3];
        }
      } else {
        for (let i = start; i < end; i++) {
          let j = i + normalized;
          if (j >= total) j -= total;
          const from = positions[j] << 2;
          const to = positions[i] << 2;
          target[to] = source[from];
          target[to + 1] = source[from + 1];
          target[to + 2] = source[from + 2];
          target[to + 3] = source[from + 3];
        }
      }

      if (options.onProgress) options.onProgress(Math.round((end / total) * 100));

      if (end < total && options.yieldTo) {
        await options.yieldTo();
      }
    }

    return normalized;
  }

  return {
    GOLDEN,
    CHUNK_PIXELS,
    normalizeShift,
    computeShift,
    permuteImageData
  };
});
