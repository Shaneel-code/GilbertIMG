(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilbertIMG = root.GilbertIMG || {};
    root.GilbertIMG.gilbert = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function buildGilbertOrder(width, height) {
    const positions = new Int32Array(width * height);
    let cursor = 0;

    function generate2d(x, y, ax, ay, bx, by) {
      const w = Math.abs(ax + ay);
      const h = Math.abs(bx + by);

      const dax = Math.sign(ax);
      const day = Math.sign(ay);
      const dbx = Math.sign(bx);
      const dby = Math.sign(by);

      if (h === 1) {
        for (let i = 0; i < w; i++) {
          positions[cursor++] = y * width + x;
          x += dax;
          y += day;
        }
        return;
      }

      if (w === 1) {
        for (let i = 0; i < h; i++) {
          positions[cursor++] = y * width + x;
          x += dbx;
          y += dby;
        }
        return;
      }

      let ax2 = Math.floor(ax / 2);
      let ay2 = Math.floor(ay / 2);
      let bx2 = Math.floor(bx / 2);
      let by2 = Math.floor(by / 2);

      const w2 = Math.abs(ax2 + ay2);
      const h2 = Math.abs(bx2 + by2);

      if (2 * w > 3 * h) {
        if ((w2 % 2) && w > 2) {
          ax2 += dax;
          ay2 += day;
        }
        generate2d(x, y, ax2, ay2, bx, by);
        generate2d(x + ax2, y + ay2, ax - ax2, ay - ay2, bx, by);
      } else {
        if ((h2 % 2) && h > 2) {
          bx2 += dbx;
          by2 += dby;
        }
        generate2d(x, y, bx2, by2, ax2, ay2);
        generate2d(x + bx2, y + by2, ax, ay, bx - bx2, by - by2);
        generate2d(
          x + (ax - dax) + (bx2 - dbx),
          y + (ay - day) + (by2 - dby),
          -bx2,
          -by2,
          -(ax - ax2),
          -(ay - ay2)
        );
      }
    }

    if (width >= height) {
      generate2d(0, 0, width, 0, 0, height);
    } else {
      generate2d(0, 0, 0, height, width, 0);
    }

    if (cursor !== positions.length) {
      const error = new Error("Gilbert curve generation failed");
      error.code = "gilbert";
      throw error;
    }

    return positions;
  }

  return { buildGilbertOrder };
});
