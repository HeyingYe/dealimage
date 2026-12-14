import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/loadImage.js', () => ({
  loadImage: vi.fn(async () => ({ naturalWidth: 4, naturalHeight: 2 })),
}));

const { default: DealImage } = await import('../src/index.js');
const { loadImage } = await import('../src/loadImage.js');

function fakeContext() {
  return {
    drawImage: vi.fn(),
    getImageData: vi.fn((x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    createImageData: vi.fn((w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })),
    putImageData: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
  };
}

beforeEach(() => {
  document.body.innerHTML = '<canvas id="canvas"></canvas>';
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () {
    this.__ctx ??= fakeContext();
    return this.__ctx;
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation((type) => `data:${type};base64,AAAA`);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DealImage constructor', () => {
  it('accepts a selector or a canvas element', () => {
    const canvas = document.querySelector('#canvas');
    expect(new DealImage({ target: '#canvas', image: 'a.png' }).canvas).toBe(canvas);
    expect(new DealImage({ target: canvas, image: 'a.png' }).canvas).toBe(canvas);
  });

  it('validates its options', () => {
    expect(() => new DealImage({ target: '#missing', image: 'a.png' })).toThrow(TypeError);
    expect(() => new DealImage({ target: '#canvas' })).toThrow(TypeError);
    expect(() => new DealImage({ target: '#canvas', image: 'a.png', mosaicSize: 0 })).toThrow(TypeError);
  });
});

describe('DealImage#draw', () => {
  it('renders to the target canvas and resolves with the data URL', async () => {
    const image = new DealImage({ target: '#canvas', image: 'https://a.com/photo.png', mosaicSize: 2 });
    const callback = vi.fn();

    const result = await image.draw({
      type: 'image/jpeg',
      mosaic: { position: [{ start: [0, 0], end: [3, 1] }] },
      frame: { position: [{ start: [0, 0], end: [3, 1] }], color: 'red' },
      callback,
    });

    expect(loadImage).toHaveBeenCalledWith('https://a.com/photo.png');
    expect(image.canvas.width).toBe(4);
    expect(image.canvas.height).toBe(2);
    expect(image.opt._ctx.fillRect).toHaveBeenCalledTimes(2);
    expect(image.opt._ctx.strokeRect).toHaveBeenCalledWith(0, 0, 3, 1);
    expect(image.opt.ctx.drawImage).toHaveBeenCalledWith(image._canvas, 0, 0);
    expect(result).toEqual({ dataURL: 'data:image/jpeg;base64,AAAA', fileName: 'photo' });
    expect(callback).toHaveBeenCalledWith(result.dataURL, 'photo');
  });

  it('rejects invalid regions before loading the image', async () => {
    loadImage.mockClear();
    const image = new DealImage({ target: '#canvas', image: 'a.png' });
    await expect(image.draw({ mosaic: { position: [] } })).rejects.toThrow(TypeError);
    expect(loadImage).not.toHaveBeenCalled();
  });

  it('applies gaussian blur to the given regions', async () => {
    const image = new DealImage({ target: '#canvas', image: 'a.png' });
    await image.draw({ blur: { position: [{ start: [0, 0], end: [3, 1] }], radius: 2 } });
    expect(image.opt._ctx.putImageData).toHaveBeenCalledTimes(1);
    const [imageData, x, y] = image.opt._ctx.putImageData.mock.calls[0];
    expect([x, y]).toEqual([0, 0]);
    expect(imageData.width).toBe(4);
    expect(imageData.height).toBe(2);
  });

  it('rejects invalid blur options before loading the image', async () => {
    loadImage.mockClear();
    const image = new DealImage({ target: '#canvas', image: 'a.png' });
    await expect(image.draw({ blur: { position: [] } })).rejects.toThrow(TypeError);
    await expect(
      image.draw({ blur: { position: [{ start: [0, 0], end: [1, 1] }], radius: 0 } }),
    ).rejects.toThrow(TypeError);
    expect(loadImage).not.toHaveBeenCalled();
  });
});
