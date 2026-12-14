import { normalizeRegion } from '../utils.js';

/**
 * 以每个色块左上角像素的颜色填充色块，实现马赛克效果。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Uint8ClampedArray} pixels 原图 RGBA 像素
 */
export function applyMosaic(ctx, pixels, width, height, regions, size) {
  for (const region of regions) {
    const area = normalizeRegion(region, width, height);
    if (!area) continue;

    for (let y = area.y0; y <= area.y1; y += size) {
      for (let x = area.x0; x <= area.x1; x += size) {
        const i = (y * width + x) * 4;
        ctx.fillStyle = `rgb(${pixels[i]}, ${pixels[i + 1]}, ${pixels[i + 2]})`;
        ctx.fillRect(x, y, Math.min(size, area.x1 - x + 1), Math.min(size, area.y1 - y + 1));
      }
    }
  }
}
