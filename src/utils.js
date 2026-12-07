export function isPlainObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function isPoint(point) {
  return Array.isArray(point) && point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]);
}

export function isRegion(region) {
  return isPlainObject(region) && isPoint(region.start) && isPoint(region.end);
}

export function assertRegions(regions, name) {
  if (!Array.isArray(regions) || regions.length === 0 || !regions.every(isRegion)) {
    throw new TypeError(`${name} 必须是由 {start: [x, y], end: [x, y]} 组成的非空数组`);
  }
}

/**
 * 将区域规整为左上角/右下角的整数坐标（包含 end），并裁剪到图片范围内；
 * 完全位于图片外时返回 null。
 */
export function normalizeRegion({ start, end }, width, height) {
  const left = Math.floor(Math.min(start[0], end[0]));
  const right = Math.floor(Math.max(start[0], end[0]));
  const top = Math.floor(Math.min(start[1], end[1]));
  const bottom = Math.floor(Math.max(start[1], end[1]));

  if (right < 0 || bottom < 0 || left >= width || top >= height) return null;

  return {
    x0: Math.max(left, 0),
    y0: Math.max(top, 0),
    x1: Math.min(right, width - 1),
    y1: Math.min(bottom, height - 1),
  };
}

export function getFileName(image) {
  const name = typeof image === 'string' ? image.split(/[?#]/)[0].split('/').pop() : (image && image.name) || '';
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}
