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
