export const normalTipRevealMs = 120;
export const tipRevealSlope = 1.42;

export function tipRevealFront(width: number, height: number, progress: number): number {
  return progress * (width + tipRevealSlope * height + 20) - 10;
}

/** Clip in local UI coordinates so the same brush works at any raster resolution. */
export function clipTipReveal(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number): void {
  const front = tipRevealFront(width, height, progress);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let y = 0; y < height; y += 5) {
    const jitter = Math.sin(y * 73.17) * 6.5;
    for (const dy of [0, 3, 5]) {
      const row = Math.min(height, y + dy);
      ctx.lineTo(Math.max(0, Math.min(width, front - tipRevealSlope * row + jitter + (dy === 3 ? 2 : -1))), row);
    }
  }
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.clip();
}
