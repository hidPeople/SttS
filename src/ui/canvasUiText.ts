import { uiTextResolution } from './fonts';

interface GlyphRun { canvas: HTMLCanvasElement; left: number; top: number }
const glyphRuns = new Map<string, GlyphRun>();
const MAX_RUNS = 64;

/** Draw text independently of the resolution of its paper or animated gauge. */
export function paintCanvasText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  size: number, bold: boolean, surfaceResolution: number, stroke = false): void {
  // A high-density paper already rasterizes glyphs directly at its own resolution.
  const resolution = Math.min(surfaceResolution, Math.ceil(uiTextResolution(size, bold)));
  x = Math.round(x);
  y = Math.round(y);
  if (resolution === surfaceResolution) {
    if (stroke) ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    return;
  }
  const key = JSON.stringify([text, ctx.font, ctx.textAlign, ctx.textBaseline, ctx.fillStyle,
    stroke && [ctx.strokeStyle, ctx.lineWidth, ctx.lineJoin], resolution]);
  let run = glyphRuns.get(key);
  if (!run) {
    const metrics = ctx.measureText(text);
    const pad = stroke ? Math.ceil(ctx.lineWidth / 2) + 1 : 1;
    const left = Math.ceil(metrics.actualBoundingBoxLeft) + pad;
    const top = Math.ceil(metrics.actualBoundingBoxAscent) + pad;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, left + Math.ceil(metrics.actualBoundingBoxRight) + pad) * resolution;
    canvas.height = Math.max(1, top + Math.ceil(metrics.actualBoundingBoxDescent) + pad) * resolution;
    const ink = canvas.getContext('2d')!;
    ink.scale(resolution, resolution);
    ink.font = ctx.font;
    ink.textAlign = ctx.textAlign;
    ink.textBaseline = ctx.textBaseline;
    if (stroke) {
      ink.lineWidth = ctx.lineWidth;
      ink.lineJoin = ctx.lineJoin;
      ink.strokeStyle = ctx.strokeStyle;
      ink.strokeText(text, left, top);
    }
    ink.fillStyle = ctx.fillStyle;
    ink.fillText(text, left, top);
    run = { canvas, left, top };
    if (glyphRuns.size >= MAX_RUNS) glyphRuns.delete(glyphRuns.keys().next().value!);
    glyphRuns.set(key, run);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = surfaceResolution < resolution;
  ctx.drawImage(run.canvas, x - run.left, y - run.top, run.canvas.width / resolution, run.canvas.height / resolution);
  ctx.restore();
}
