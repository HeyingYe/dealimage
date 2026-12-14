import { applyMosaic } from './filters/mosaic.js';
import { applyBlur } from './filters/blur.js';
import { drawFrame } from './filters/frame.js';
import { loadImage } from './loadImage.js';
import { assertRegions, getFileName } from './utils.js';

export default class DealImage {
  /**
   * @param {object} options
   * @param {string|HTMLCanvasElement} options.target canvas 元素或其选择器
   * @param {string|Blob} options.image 图片 URL 或 File/Blob 对象
   * @param {number} [options.mosaicSize=20] 马赛克色块大小（像素）
   */
  constructor({ target, image, mosaicSize = 20 } = {}) {
    const canvas = typeof target === 'string' ? document.querySelector(target) : target;

    if (!canvas || typeof canvas.getContext !== 'function') {
      throw new TypeError('target 必须是 canvas 元素或其选择器');
    }
    if (!image) throw new TypeError('缺少图片 url 或 File 对象');
    if (!Number.isInteger(mosaicSize) || mosaicSize <= 0) {
      throw new TypeError('mosaicSize 必须是正整数');
    }

    this.canvas = canvas;
    this._canvas = document.createElement('canvas');
    this.opt = {
      image,
      mosaicSize,
      ctx: canvas.getContext('2d'),
      _ctx: this._canvas.getContext('2d'),
      fileName: getFileName(image),
    };
  }

  /**
   * 绘制图片并应用马赛克/线框，结果同时输出到目标 canvas。
   * @returns {Promise<{dataURL: string, fileName: string}>}
   */
  async draw({ type = 'image/png', quality, mosaic, blur, frame, callback } = {}) {
    if (mosaic) assertRegions(mosaic.position, 'mosaic.position');
    if (blur) {
      assertRegions(blur.position, 'blur.position');
      if (blur.radius !== undefined && (!Number.isInteger(blur.radius) || blur.radius <= 0)) {
        throw new TypeError('blur.radius 必须是正整数');
      }
    }
    if (frame) assertRegions(frame.position, 'frame.position');

    const { mosaicSize, ctx, _ctx, fileName } = this.opt;
    const img = await loadImage(this.opt.image);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    this.canvas.width = this._canvas.width = width;
    this.canvas.height = this._canvas.height = height;

    _ctx.drawImage(img, 0, 0);
    this.imageData = _ctx.getImageData(0, 0, width, height).data;

    if (blur) applyBlur(_ctx, this.imageData, width, height, blur.position, blur.radius);
    if (mosaic) applyMosaic(_ctx, this.imageData, width, height, mosaic.position, mosaicSize);
    if (frame) drawFrame(_ctx, frame.position, frame);

    ctx.drawImage(this._canvas, 0, 0);

    const dataURL = this.canvas.toDataURL(type, quality);
    if (typeof callback === 'function') callback(dataURL, fileName);

    return { dataURL, fileName };
  }
}
