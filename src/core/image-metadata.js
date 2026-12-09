(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilbertIMG = root.GilbertIMG || {};
    root.GilbertIMG.imageMetadata = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MAGIC = "GIMG";
  const VERSION = 1;
  const PNG_CHUNK_TYPE = "giTF";
  const JPEG_APP15 = 0xef;
  const MAX_PAYLOAD = 1024;
  const KEY_LIMIT = 1.618;
  const ENCODER = new TextEncoder();
  const DECODER = new TextDecoder("utf-8", { fatal: true });
  let crcTable = null;

  function getCrcTable() {
    if (crcTable) return crcTable;
    crcTable = new Uint32Array(256);
    for (let index = 0; index < 256; index += 1) {
      let value = index;
      for (let bit = 0; bit < 8; bit += 1) {
        value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
      }
      crcTable[index] = value >>> 0;
    }
    return crcTable;
  }

  function crc32(bytes, start = 0, end = bytes.length) {
    const table = getCrcTable();
    let value = 0xffffffff;
    for (let index = start; index < end; index += 1) {
      value = table[(value ^ bytes[index]) & 0xff] ^ (value >>> 8);
    }
    return (value ^ 0xffffffff) >>> 0;
  }

  function readU32(bytes, offset) {
    return (
      (bytes[offset] << 24)
      | (bytes[offset + 1] << 16)
      | (bytes[offset + 2] << 8)
      | bytes[offset + 3]
    ) >>> 0;
  }

  function writeU32(bytes, offset, value) {
    bytes[offset] = (value >>> 24) & 0xff;
    bytes[offset + 1] = (value >>> 16) & 0xff;
    bytes[offset + 2] = (value >>> 8) & 0xff;
    bytes[offset + 3] = value & 0xff;
  }

  function ascii(bytes, start, end) {
    let text = "";
    for (let index = start; index < end; index += 1) text += String.fromCharCode(bytes[index]);
    return text;
  }

  function asciiBytes(text) {
    const bytes = new Uint8Array(text.length);
    for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index) & 0xff;
    return bytes;
  }

  function concat(parts) {
    const length = parts.reduce((total, part) => total + part.length, 0);
    const output = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) {
      output.set(part, offset);
      offset += part.length;
    }
    return output;
  }

  function isPng(bytes) {
    return bytes.length >= 8
      && bytes[0] === 0x89
      && bytes[1] === 0x50
      && bytes[2] === 0x4e
      && bytes[3] === 0x47
      && bytes[4] === 0x0d
      && bytes[5] === 0x0a
      && bytes[6] === 0x1a
      && bytes[7] === 0x0a;
  }

  function isJpeg(bytes) {
    return bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
  }

  function normalizeParams(params = {}) {
    const keyText = String(params.key);
    const key = Number(keyText);
    const passes = Number(params.passes);
    const width = Number(params.width);
    const height = Number(params.height);

    if (!keyText || keyText.length > 64 || !Number.isFinite(key) || key <= 0 || key >= KEY_LIMIT) {
      throw new Error("Invalid metadata shift factor");
    }
    if (!Number.isInteger(passes) || passes < 1 || !Number.isSafeInteger(passes)) {
      throw new Error("Invalid metadata pass count");
    }
    if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
      throw new Error("Invalid metadata dimensions");
    }

    return { keyText, passes, width, height };
  }

  function checksumFor(params) {
    const canonical = [
      VERSION,
      params.keyText,
      params.passes,
      params.width,
      params.height
    ].join("|");
    return crc32(ENCODER.encode(canonical)).toString(16).padStart(8, "0");
  }

  function buildPayload(params) {
    const normalized = normalizeParams(params);
    return ENCODER.encode(JSON.stringify({
      magic: MAGIC,
      v: VERSION,
      key: normalized.keyText,
      passes: normalized.passes,
      w: normalized.width,
      h: normalized.height,
      crc: checksumFor(normalized)
    }));
  }

  function parsePayload(payload) {
    if (!payload || payload.length === 0 || payload.length > MAX_PAYLOAD) return null;

    let record;
    try {
      record = JSON.parse(DECODER.decode(payload));
    } catch (error) {
      return null;
    }

    if (!record || record.magic !== MAGIC || record.v !== VERSION) return null;

    const keyText = typeof record.key === "string" ? record.key : String(record.key);
    const key = Number(keyText);
    const passes = Number(record.passes);
    const width = Number(record.w);
    const height = Number(record.h);

    if (!keyText || keyText.length > 64 || !Number.isFinite(key) || key <= 0 || key >= KEY_LIMIT) {
      return null;
    }
    if (!Number.isInteger(passes) || passes < 1 || !Number.isSafeInteger(passes)) return null;
    if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) return null;
    if (String(record.crc || "").toLowerCase() !== checksumFor({ keyText, passes, width, height })) {
      return null;
    }

    return { key, keyText, times: passes, width, height };
  }

  function findPngChunk(bytes, type) {
    if (!isPng(bytes)) return null;
    let offset = 8;

    while (offset + 12 <= bytes.length) {
      const length = readU32(bytes, offset);
      if (length > bytes.length - offset - 12) return null;

      const typeStart = offset + 4;
      const dataStart = offset + 8;
      const dataEnd = dataStart + length;
      const chunkEnd = dataEnd + 4;
      const chunkType = ascii(bytes, typeStart, dataStart);

      if (chunkType === type) {
        return { start: offset, end: chunkEnd, dataStart, dataEnd };
      }
      if (chunkType === "IEND") break;
      offset = chunkEnd;
    }

    return null;
  }

  function makePngChunk(type, payload) {
    const typeBytes = asciiBytes(type);
    const chunk = new Uint8Array(12 + payload.length);
    writeU32(chunk, 0, payload.length);
    chunk.set(typeBytes, 4);
    chunk.set(payload, 8);
    writeU32(chunk, 8 + payload.length, crc32(chunk, 4, 8 + payload.length));
    return chunk;
  }

  function readPngDetailed(bytes) {
    const chunk = findPngChunk(bytes, PNG_CHUNK_TYPE);
    if (!chunk) return { status: "missing", params: null };

    const expectedCrc = readU32(bytes, chunk.dataEnd);
    const actualCrc = crc32(bytes, chunk.start + 4, chunk.dataEnd);
    if (expectedCrc !== actualCrc) return { status: "invalid", params: null };

    const params = parsePayload(bytes.subarray(chunk.dataStart, chunk.dataEnd));
    return params
      ? { status: "ok", params }
      : { status: "invalid", params: null };
  }

  function writePng(bytes, params) {
    const existing = findPngChunk(bytes, PNG_CHUNK_TYPE);
    let base = bytes;
    if (existing) {
      base = concat([bytes.subarray(0, existing.start), bytes.subarray(existing.end)]);
    }

    const ihdr = findPngChunk(base, "IHDR");
    if (!ihdr) throw new Error("PNG IHDR chunk is missing");

    const chunk = makePngChunk(PNG_CHUNK_TYPE, buildPayload(params));
    return concat([base.subarray(0, ihdr.end), chunk, base.subarray(ihdr.end)]);
  }

  function forEachJpegSegment(bytes, callback) {
    if (!isJpeg(bytes)) return;

    let offset = 2;
    while (offset < bytes.length) {
      if (bytes[offset] !== 0xff) return;
      const markerStart = offset;
      while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
      if (offset >= bytes.length) return;

      const marker = bytes[offset];
      offset += 1;
      if (marker === 0xd8 || marker === 0xd9) continue;
      if (marker === 0xda) return;
      if (marker >= 0xd0 && marker <= 0xd7) continue;
      if (offset + 2 > bytes.length) return;

      const length = (bytes[offset] << 8) | bytes[offset + 1];
      if (length < 2 || offset + length > bytes.length) return;

      const dataStart = offset + 2;
      const dataEnd = offset + length;
      if (callback(marker, markerStart, offset + length, dataStart, dataEnd) === false) return;
      offset += length;
    }
  }

  function readJpegDetailed(bytes) {
    let found = false;
    let params = null;

    forEachJpegSegment(bytes, (marker, start, end, dataStart, dataEnd) => {
      if (marker !== JPEG_APP15) return;
      found = true;
      const parsed = parsePayload(bytes.subarray(dataStart, dataEnd));
      if (parsed) {
        params = parsed;
        return false;
      }
    });

    if (params) return { status: "ok", params };
    return { status: found ? "invalid" : "missing", params: null };
  }

  function findJpegMetadataSegment(bytes) {
    let result = null;
    forEachJpegSegment(bytes, (marker, start, end, dataStart, dataEnd) => {
      if (marker !== JPEG_APP15) return;
      if (parsePayload(bytes.subarray(dataStart, dataEnd))) {
        result = { start, end };
        return false;
      }
    });
    return result;
  }

  function jpegInsertionOffset(bytes) {
    if (!isJpeg(bytes)) throw new Error("Invalid JPEG file");

    const offset = 2;
    if (offset + 4 > bytes.length || bytes[offset] !== 0xff) return offset;

    let markerOffset = offset;
    while (markerOffset < bytes.length && bytes[markerOffset] === 0xff) markerOffset += 1;
    if (markerOffset >= bytes.length || bytes[markerOffset] !== 0xe0) return offset;

    const lengthOffset = markerOffset + 1;
    if (lengthOffset + 2 > bytes.length) return offset;
    const length = (bytes[lengthOffset] << 8) | bytes[lengthOffset + 1];
    if (length < 2 || lengthOffset + length > bytes.length) return offset;
    return lengthOffset + length;
  }

  function makeJpegSegment(payload) {
    const length = payload.length + 2;
    if (length > 0xffff) throw new Error("JPEG metadata payload is too large");
    const segment = new Uint8Array(4 + payload.length);
    segment[0] = 0xff;
    segment[1] = JPEG_APP15;
    segment[2] = (length >>> 8) & 0xff;
    segment[3] = length & 0xff;
    segment.set(payload, 4);
    return segment;
  }

  function writeJpeg(bytes, params) {
    const existing = findJpegMetadataSegment(bytes);
    let base = bytes;
    if (existing) {
      base = concat([bytes.subarray(0, existing.start), bytes.subarray(existing.end)]);
    }

    const segment = makeJpegSegment(buildPayload(params));
    const insertion = jpegInsertionOffset(base);
    return concat([base.subarray(0, insertion), segment, base.subarray(insertion)]);
  }

  function readDetailedFromBytes(bytes) {
    if (!bytes || !bytes.length) return { status: "empty", params: null };
    if (isPng(bytes)) return readPngDetailed(bytes);
    if (isJpeg(bytes)) return readJpegDetailed(bytes);
    return { status: "unsupported", params: null };
  }

  function readFromBytes(bytes) {
    return readDetailedFromBytes(bytes).params;
  }

  function attachToBytes(bytes, mime, params) {
    const type = String(mime || "").toLowerCase();
    if (type.includes("png") || isPng(bytes)) return writePng(bytes, params);
    if (type.includes("jpeg") || type.includes("jpg") || isJpeg(bytes)) return writeJpeg(bytes, params);
    throw new Error("Unsupported image format for metadata");
  }

  async function readDetailed(blob) {
    if (!blob || typeof blob.slice !== "function") {
      return { status: "unsupported", params: null };
    }

    try {
      const header = blob.slice(0, Math.min(blob.size || 0, 1024 * 1024));
      const buffer = await header.arrayBuffer();
      return readDetailedFromBytes(new Uint8Array(buffer));
    } catch (error) {
      return { status: "invalid", params: null, error };
    }
  }

  async function read(blob) {
    return (await readDetailed(blob)).params;
  }

  async function attach(blob, params) {
    const buffer = await blob.arrayBuffer();
    const output = attachToBytes(new Uint8Array(buffer), blob.type, params);
    return new Blob([output], {
      type: blob.type || (isPng(output) ? "image/png" : "image/jpeg")
    });
  }

  return {
    MAGIC,
    VERSION,
    PNG_CHUNK_TYPE,
    read,
    readDetailed,
    readDetailedFromBytes,
    readFromBytes,
    attach,
    attachToBytes
  };
});
