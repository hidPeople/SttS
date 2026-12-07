export const normalTipRevealMs = 120;
export const tipRevealSlope = 1.42;

export function tipRevealFront(width: number, height: number, progress: number): number {
  return progress * (width + tipRevealSlope * height + 20) - 10;
}

/** Clip in local UI coordinates so the same brush works at any raster resolution. */
export function clipTipReveal(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number,
  origin: 'topLeft' | 'bottomRight' = 'topLeft'): void {
  const front = tipRevealFront(width, height, progress);
  const reverse = origin === 'bottomRight';
  ctx.beginPath();
  ctx.moveTo(reverse ? width : 0, reverse ? height : 0);
  for (let y = 0; y < height; y += 5) {
    const jitter = Math.sin(y * 73.17) * 6.5;
    for (const dy of [0, 3, 5]) {
      const row = Math.min(height, y + dy);
      const x = Math.max(0, Math.min(width, front - tipRevealSlope * row + jitter + (dy === 3 ? 2 : -1)));
      ctx.lineTo(reverse ? width - x : x, reverse ? height - row : row);
    }
  }
  ctx.lineTo(reverse ? width : 0, reverse ? 0 : height);
  ctx.closePath();
  ctx.clip();
}
