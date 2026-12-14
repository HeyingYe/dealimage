import { normalizeRegion } from '../utils.js';

/**
 * 生成一维高斯卷积核，长度 2*radius+1，权重归一化。
 * sigma 取 radius/2，使核覆盖约 ±2σ。
 */
export function gaussianKernel(radius) {
  const sigma = Math.max(radius / 2, 0.5);
  const kernel = new Float64Array(radius * 2 + 1);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const weight = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + radius] = weight;
    sum += weight;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum;
  return kernel;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/**
 * 对区域内像素做可分离高斯模糊（先水平后垂直），越界采样 clamp 到区域边缘，
 * 保证模糊不会把区域外的清晰像素带进来。
 */
function blurRegion(pixels, width, area, radius) {
  const kernel = gaussianKernel(radius);
  const w = area.x1 - area.x0 + 1;
  const h = area.y1 - area.y0 + 1;
  const src = new Float64Array(w * h * 4);
  const tmp = new Float64Array(w * h * 4);
  const out = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((area.y0 + y) * width + area.x0 + x) * 4;
      for (let c = 0; c < 4; c++) src[(y * w + x) * 4 + c] = pixels[i + c];
    }
  }

  const pass = (input, output, horizontal) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        for (let c = 0; c < 4; c++) {
          let acc = 0;
          for (let k = -radius; k <= radius; k++) {
            const sx = horizontal ? clamp(x + k, 0, w - 1) : x;
            const sy = horizontal ? y : clamp(y + k, 0, h - 1);
            acc += kernel[k + radius] * input[(sy * w + sx) * 4 + c];
          }
          output[(y * w + x) * 4 + c] = acc;
        }
      }
    }
  };

  pass(src, tmp, true);
  pass(tmp, out, false);
  return { out, w, h };
}

/**
 * 对每个区域做高斯模糊并写回画布。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Uint8ClampedArray} pixels 原图 RGBA 像素
 * @param {number} radius 模糊半径（像素），越大越模糊
 */
export function applyBlur(ctx, pixels, width, height, regions, radius = 8) {
  if (!Number.isInteger(radius) || radius <= 0) {
    throw new TypeError('blur.radius 必须是正整数');
  }

  for (const region of regions) {
    const area = normalizeRegion(region, width, height);
    if (!area) continue;

    const { out, w, h } = blurRegion(pixels, width, area, radius);
    const imageData = ctx.createImageData
      ? ctx.createImageData(w, h)
      : { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    imageData.data.set(out);
    ctx.putImageData(imageData, area.x0, area.y0);
  }
}
