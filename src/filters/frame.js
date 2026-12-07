/**
 * 在每个区域上描绘矩形线框。
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawFrame(ctx, regions, { color = '#000', lineWidth = 1 } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

  for (const { start, end } of regions) {
    const x = Math.min(start[0], end[0]);
    const y = Math.min(start[1], end[1]);
    ctx.strokeRect(x, y, Math.abs(end[0] - start[0]), Math.abs(end[1] - start[1]));
  }

  ctx.restore();
}
