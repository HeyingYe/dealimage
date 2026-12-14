import { describe, expect, it } from 'vitest';
import { assertRegions, getFileName, normalizeRegion } from '../src/utils.js';

describe('getFileName', () => {
  it('strips path, query and extension from URLs', () => {
    expect(getFileName('https://a.com/img/photo.png?v=1#x')).toBe('photo');
    expect(getFileName('https://a.com/img/my.photo.jpg')).toBe('my.photo');
    expect(getFileName('https://avatars1.githubusercontent.com/u/25859283?v=4')).toBe('25859283');
  });

  it('uses the name of File objects', () => {
    expect(getFileName({ name: 'cat.jpeg' })).toBe('cat');
    expect(getFileName(new Blob([]))).toBe('');
  });
});

describe('assertRegions', () => {
  it('accepts valid regions', () => {
    expect(() => assertRegions([{ start: [0, 0], end: [10, 10] }], 'p')).not.toThrow();
  });

  it.each([undefined, [], [{}], [{ start: [0], end: [1, 1] }], [{ start: [0, 0], end: ['1', 1] }]])(
    'rejects %j',
    (regions) => {
      expect(() => assertRegions(regions, 'p')).toThrow(TypeError);
    },
  );
});

describe('normalizeRegion', () => {
  it('orders corners and clamps to the image', () => {
    expect(normalizeRegion({ start: [120, 80], end: [-5, 10.7] }, 100, 50)).toEqual({ x0: 0, y0: 10, x1: 99, y1: 49 });
  });

  it('returns null for regions outside the image', () => {
    expect(normalizeRegion({ start: [100, 0], end: [200, 10] }, 100, 50)).toBeNull();
    expect(normalizeRegion({ start: [-20, -20], end: [-1, -1] }, 100, 50)).toBeNull();
  });
});
