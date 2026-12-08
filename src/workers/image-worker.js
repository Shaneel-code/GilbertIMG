importScripts(
  "../core/gilbert.js",
  "../core/permutation.js",
  "../core/color.js",
  "../core/image-codec.js"
);

const { buildGilbertOrder } = self.GilbertIMG.gilbert;
const { computeShift, permuteImageData } = self.GilbertIMG.permutation;
const { invertImageData } = self.GilbertIMG.color;
const { bufferToBlob } = self.GilbertIMG.imageCodec;

let cache = null;

function getPositions(width, height) {
  if (cache && cache.width === width && cache.height === height) {
    return cache.positions;
  }
  const positions = buildGilbertOrder(width, height);
  cache = { width, height, positions };
  return positions;
}

self.onmessage = async (event) => {
  const { id, buffer, width, height, mode, key, times, invert, lossless } = event.data;
  const total = width * height;

  try {
    if (!buffer || !width || !height || total !== width * height) {
      const error = new Error("Invalid image buffer");
      error.code = "process";
      throw error;
    }

    const { shift } = computeShift(total, key, times);
    const source = new Uint8ClampedArray(buffer);
    const targetBuffer = new ArrayBuffer(buffer.byteLength);
    const target = new Uint8ClampedArray(targetBuffer);
    const positions = getPositions(width, height);
    const encrypting = mode === "encrypt";

    await permuteImageData(source, target, positions, shift, encrypting, {
      onProgress: (progress) => {
        self.postMessage({ id, type: "progress", progress });
      }
    });

    if (invert) {
      invertImageData(target);
    }

    const blob = await bufferToBlob(
      targetBuffer,
      width,
      height,
      lossless ? "image/png" : "image/jpeg"
    );

    self.postMessage({
      id,
      type: "done",
      blob,
      buffer: targetBuffer,
      width,
      height,
      shift,
      total
    }, [targetBuffer]);
  } catch (error) {
    self.postMessage({
      id,
      type: "error",
      code: error.code || "process",
      message: error.message || ""
    });
  }
};
