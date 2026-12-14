import { describe, expect, it } from 'vitest';
import { applyMosaic } from '../src/filters/mosaic.js';
import { drawFrame } from '../src/filters/frame.js';

function recordingContext() {
  const calls = [];
  const ctx = new Proxy(
    { calls },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return (...args) => calls.push([prop, ...args]);
      },
      set(target, prop, value) {
        calls.push([`set:${String(prop)}`, value]);
        return true;
      },
    },
  );
  return ctx;
}

describe('applyMosaic', () => {
  it('fills blocks with the color of their top-left pixel, clipped to the region', () => {
    const width = 4;
    const height = 4;
    const pixels = new Uint8ClampedArray(width * height * 4);
    pixels.set([10, 20, 30, 255], 0);
    pixels.set([40, 50, 60, 255], (0 * width + 2) * 4);

    const ctx = recordingContext();
    applyMosaic(ctx, pixels, width, height, [{ start: [0, 0], end: [2, 0] }], 2);

    expect(ctx.calls).toEqual([
      ['set:fillStyle', 'rgb(10, 20, 30)'],
      ['fillRect', 0, 0, 2, 1],
      ['set:fillStyle', 'rgb(40, 50, 60)'],
      ['fillRect', 2, 0, 1, 1],
    ]);
  });

  it('skips regions outside the image', () => {
    const ctx = recordingContext();
    applyMosaic(ctx, new Uint8ClampedArray(16), 2, 2, [{ start: [5, 5], end: [9, 9] }], 2);
    expect(ctx.calls).toEqual([]);
  });
});

describe('drawFrame', () => {
  it('strokes a rectangle per region using the given style', () => {
    const ctx = recordingContext();
    drawFrame(ctx, [{ start: [150, 150], end: [50, 60] }], { color: 'red', lineWidth: 2 });

    expect(ctx.calls).toEqual([
      ['save'],
      ['set:strokeStyle', 'red'],
      ['set:lineWidth', 2],
      ['strokeRect', 50, 60, 100, 90],
      ['restore'],
    ]);
  });
});

describe('applyBlur', () => {
  it('writes a gaussian-blurred copy of the region back with putImageData', async () => {
    const { applyBlur } = await import('../src/filters/blur.js');
    // 5x1 image, single-channel intensity ramp in R, G/B/A zeroed out except alpha
    const width = 5;
    const height = 1;
    const pixels = new Uint8ClampedArray(width * height * 4);
    [0, 0, 0, 200, 0].forEach((r, x) => {
      const i = x * 4;
      pixels[i] = r;
      pixels[i + 3] = 255;
    });

    const writes = [];
    const ctx = {
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (imageData, x, y) => writes.push({ imageData, x, y }),
    };

    applyBlur(ctx, pixels, width, height, [{ start: [0, 0], end: [4, 0] }], 1);

    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({ x: 0, y: 0 });
    const out = writes[0].imageData.data;
    // impulse at x=3 spreads to neighbors: center stays strongest, neighbors equal, edges clamped
    const rs = [0, 1, 2, 3, 4].map((x) => out[x * 4]);
    expect(rs[3]).toBeGreaterThan(rs[2]);
    expect(rs[2]).toBeCloseTo(rs[4], 5);
    expect(rs[2]).toBeGreaterThan(0);
    // alpha stays opaque
    expect(out[3]).toBe(255);
  });

  it('does not modify pixels outside the region', async () => {
    const { applyBlur } = await import('../src/filters/blur.js');
    const width = 4;
    const height = 1;
    const pixels = new Uint8ClampedArray(width * height * 4);
    pixels.fill(255);

    const writes = [];
    const ctx = {
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (imageData, x, y) => writes.push({ imageData, x, y }),
    };

    applyBlur(ctx, pixels, width, height, [{ start: [1, 0], end: [2, 0] }], 2);

    expect(writes).toHaveLength(1);
    expect(writes[0].x).toBe(1);
    expect(writes[0].imageData.width).toBe(2);
  });

  it('skips regions outside the image', async () => {
    const { applyBlur } = await import('../src/filters/blur.js');
    const ctx = { putImageData: () => { throw new Error('should not write'); } };
    applyBlur(ctx, new Uint8ClampedArray(16), 2, 2, [{ start: [5, 5], end: [9, 9] }], 2);
  });

  it('rejects a non-positive-integer radius', async () => {
    const { applyBlur } = await import('../src/filters/blur.js');
    expect(() => applyBlur({}, new Uint8ClampedArray(4), 1, 1, [{ start: [0, 0], end: [0, 0] }], 0)).toThrow(TypeError);
  });
});

describe('gaussianKernel', () => {
  it('is symmetric, normalized, and sized 2*radius+1', async () => {
    const { gaussianKernel } = await import('../src/filters/blur.js');
    const kernel = gaussianKernel(3);
    expect(kernel).toHaveLength(7);
    expect(kernel.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    for (let i = 0; i < 3; i++) expect(kernel[i]).toBeCloseTo(kernel[6 - i], 12);
    expect(kernel[3]).toBeGreaterThan(kernel[2]);
  });
});
