import { renderScale } from '../models/renderResolution';
import type Phaser from 'phaser';
import dimensions from '../../assets/ui/crayon-strokes.json';
import coverageUrl from '../../assets/ui/crayon-coverage.webp';
import paperUrl from '../../assets/ui/menu-paper.webp';

const coverageKey = 'shared-crayon-coverage';
const paperKey = 'shared-menu-paper';
const { width, height, frames, enabledVariants } = dimensions;
// The artwork catalog numbers strokes from 01; texture rows start at zero.
const variantRows = enabledVariants.map(number => number - 1);

export function preloadCrayonMaterial(scene: Phaser.Scene): void {
  if (!scene.textures.exists(coverageKey)) scene.load.image(coverageKey, coverageUrl);
  if (!scene.textures.exists(paperKey)) scene.load.image(paperKey, paperUrl);
}

/** Crop a continuous piece of paper, keeping the grain at its native aspect ratio. */
function drawPaperGrain(ctx: CanvasRenderingContext2D, paper: HTMLImageElement, w: number, h: number,
  originX = 0.5, originY = 0.5): void {
  const scale = Math.min(1, paper.width / w, paper.height / h);
  const sw = w * scale, sh = h * scale;
  ctx.drawImage(paper, (paper.width - sw) * originX, (paper.height - sh) * originY, sw, sh, 0, 0, w, h);
}

export function paintCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  return canvas;
}

type Stroke = { x: number; y: number; w: number; h: number; variant: number };

export type CrayonSurface = 'label' | 'button' | 'panel';
type PaperOrigin = { x: number; y: number };

/** Place overlapping brush passes at their natural scale even on very wide or tall panels. */
export function crayonArtwork(w: number, h: number, surface?: CrayonSurface, paperOrigin?: PaperOrigin, density = 1) {
  const staggeredEdges = surface === 'button' || surface === 'label';
  let seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const brushHeight = Math.min(h, Math.max(13, Math.min(42, h * (staggeredEdges ? .42 + random() * .15 : .35))));
  const brushWidth = Math.min(w, brushHeight * width / height);
  const rows = 1 + Math.ceil((h - brushHeight) / (brushHeight * .40));
  const strokes: Stroke[] = [];
  const endSpread = Math.min(w * .12, h * .56, 24);
  let entry = staggeredEdges ? random() : 0, exit = staggeredEdges ? random() : 0;
  for (let row = 0; row < rows; row++) {
    const y = row * (h - brushHeight) / Math.max(1, rows - 1);
    const inset = Math.min(6, (w - brushWidth) * .1, brushWidth * .055);
    // Each lift of the hand moves the two ends independently. Keep the centre covered.
    if (staggeredEdges) {
      entry = (entry + .28 + random() * .44) % 1;
      exit = (exit + .28 + random() * .44) % 1;
    }
    const left = staggeredEdges ? entry * endSpread : random() * inset;
    const right = w - (staggeredEdges ? exit * endSpread : random() * inset);
    const passWidth = Math.min(brushWidth, right - left);
    const columns = 1 + Math.ceil(((staggeredEdges ? right - left : w) - passWidth) / (passWidth * .77));
    for (let column = 0; column < columns; column++) {
      const x = left + column * (right - left - passWidth) / Math.max(1, columns - 1);
      const dy = row > 0 && row < rows - 1 ? (random() - .5) * brushHeight * .08 : 0;
      const variant = variantRows[Math.floor(random() * variantRows.length)];
      strokes.push({ x, y: y + dy, w: passWidth, h: brushHeight, variant });
    }
  }
  // Keep the paper stationary across redraws, even when the brush layout changes.
  paperOrigin ??= surface === 'panel' ? { x: .5, y: .5 } : { x: random(), y: random() };
  // Lay out strokes in authored units. Only scale the finished geometry so
  // resolution never changes stroke count, edge variation or sweep timing.
  if (density !== 1) {
    for (const stroke of strokes) {
      stroke.x *= density; stroke.y *= density; stroke.w *= density; stroke.h *= density;
    }
  }
  return { strokes, surface, w: w * density, h: h * density, paperOrigin, density };
}

function drawStrokes(ctx: CanvasRenderingContext2D, sheet: CanvasImageSource, strokes: Stroke[], progress: number, sweepWidth?: number) {
  const count = strokes.length * Math.min(1, progress);
  const end = sweepWidth ? strokes.length : count;
  // Each stroke advances monotonically, so the sum changes once per visible update.
  let step = 0;
  for (let i = 0; i < end; i++) {
    const stroke = strokes[i];
    // Buttons sweep all rows together. End Turn and other effects keep their original stroke order.
    const amount = sweepWidth ? (progress * sweepWidth - stroke.x) / stroke.w : count - i;
    if (amount <= 0) continue;
    const frame = Math.min(frames - 1, Math.floor(amount * frames));
    step += frame + 1;
    ctx.drawImage(sheet, frame * width, stroke.variant * height, width, height, stroke.x, stroke.y, stroke.w, stroke.h);
  }
  return step;
}

/** Compose the paper before painting the text and revealing the finished tip. */
export function drawTipPaper(scene: Phaser.Scene, ctx: CanvasRenderingContext2D,
  { strokes, w, h }: ReturnType<typeof crayonArtwork>, light: boolean): void {
  // One coverage mask supplies both the rim and the inset face at the Tips' text resolution.
  const mask = paintCanvas(ctx.canvas.width, ctx.canvas.height);
  const brush = mask.getContext('2d')!;
  brush.scale(mask.width / w, mask.height / h);
  drawStrokes(brush, scene.textures.get(coverageKey).getSourceImage() as HTMLImageElement, strokes, 1);
  brush.globalCompositeOperation = 'source-in';
  brush.fillStyle = light ? '#d1bfbc' : '#957e92';
  brush.fillRect(0, 0, w, h);
  ctx.drawImage(mask, 0, 0, w, h);
  brush.fillStyle = light ? '#faf6ee' : '#302934';
  brush.fillRect(0, 0, w, h);
  const inset = 1.5;
  ctx.drawImage(mask, inset, inset, w - 2 * inset, h - 2 * inset);

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = .35;
  drawPaperGrain(ctx, scene.textures.get(paperKey).getSourceImage() as HTMLImageElement, w, h);
  ctx.restore();
}

const buttonLayers = new WeakMap<CanvasRenderingContext2D, HTMLCanvasElement>();

type PaintedButton = { image: CanvasImageSource; art: ReturnType<typeof crayonArtwork>; pigment?: HTMLCanvasElement };

/** One fresh set of strokes per press, shared by navigation and hold-to-unlock. */
export function prepareButtonPaint(scene: Phaser.Scene, base: HTMLCanvasElement, oldArt: PaintedButton['art'] | undefined, color: number) {
  const { width, height } = base;
  const ink = paintCanvas(width, height);
  const art = crayonArtwork(width / renderScale, height / renderScale, 'button', undefined, renderScale);
  // A finished edge already contains the brush alpha. Masking it again would
  // square that alpha during the sweep, leaving a pale fringe until release.
  const pigment = paintCanvas(width, height);
  const fill = pigment.getContext('2d')!;
  fill.fillRect(0, 0, width, height);
  colorWax(scene, fill, art, color);
  const finished = ink.getContext('2d')!;
  drawStrokes(finished, scene.textures.get(coverageKey).getSourceImage() as HTMLImageElement, art.strokes, 1);
  finished.globalCompositeOperation = 'source-in';
  finished.drawImage(pigment, 0, 0);
  const old = { image: base, art: oldArt ?? art };
  const fresh = { image: ink, art, pigment };
  return { ink, art, paint: (ctx: CanvasRenderingContext2D, progress: number) => repaintButton(scene, ctx, old, fresh, progress) };
}

/** Use the actual strokes of each button for both erasing and laying down wax.
 * The finished texture supplies its original paper grain and hover colour. */
export function repaintButton(scene: Phaser.Scene, ctx: CanvasRenderingContext2D,
  old: PaintedButton, fresh: PaintedButton, progress: number): number {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  if (progress <= 0 || progress >= 1) {
    ctx.drawImage(progress <= 0 ? old.image : fresh.image, 0, 0, w, h);
    return 0;
  }
  const sheet = scene.textures.get(coverageKey).getSourceImage() as HTMLImageElement;
  ctx.drawImage(old.image, 0, 0, w, h);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  drawStrokes(ctx, sheet, old.art.strokes, progress, old.art.w);
  ctx.restore();

  const layer = buttonLayer(ctx, w, h);
  const brush = layer.getContext('2d')!;
  brush.clearRect(0, 0, w, h);
  const step = drawStrokes(brush, sheet, fresh.art.strokes, progress, fresh.art.w);
  brush.save();
  brush.globalCompositeOperation = 'source-in';
  brush.drawImage(fresh.pigment ?? fresh.image, 0, 0, w, h);
  brush.restore();
  ctx.drawImage(layer, 0, 0);
  return step;
}

function buttonLayer(ctx: CanvasRenderingContext2D, w: number, h: number) {
  let layer = buttonLayers.get(ctx);
  if (!layer || layer.width !== Math.ceil(w) || layer.height !== Math.ceil(h)) {
    layer = paintCanvas(w, h);
    buttonLayers.set(ctx, layer);
  }
  return layer;
}

export function drawCrayon(scene: Phaser.Scene, ctx: CanvasRenderingContext2D,
  art: ReturnType<typeof crayonArtwork>, color: number, progress = 1, horizontal = false): void {
  const { strokes, w, h } = art;
  if (progress <= 0) return;
  const coverage = scene.textures.get(coverageKey).getSourceImage() as HTMLImageElement;
  if (ctx.globalCompositeOperation === 'destination-out') {
    drawStrokes(ctx, coverage, strokes, progress);
    return;
  }
  // A complete patch is drawn on a cleared canvas. Isolate incoming strokes
  // during a wipe so the paper never tints the outgoing patch.
  const layer = progress < 1 && !horizontal ? buttonLayer(ctx, w, h) : undefined;
  const brush = layer ? layer.getContext('2d')! : ctx;
  if (layer) brush.clearRect(0, 0, layer.width, layer.height);
  drawStrokes(brush, coverage, strokes, progress, horizontal ? w : undefined);
  colorWax(scene, brush, art, color);
  if (layer) ctx.drawImage(layer, 0, 0);
}

function colorWax(scene: Phaser.Scene, brush: CanvasRenderingContext2D,
  { surface, w, h, paperOrigin, density }: ReturnType<typeof crayonArtwork>, color: number) {
  brush.save();
  brush.scale(density, density);
  w /= density; h /= density;
  brush.fillStyle = '#' + color.toString(16).padStart(6, '0');
  if (surface === 'panel') {
    // Keep menu interiors opaque, preserving the outer half-stroke on each edge.
    const margin = 21;
    brush.globalCompositeOperation = 'destination-over';
    brush.fillRect(margin, margin, w - 2 * margin, h - 2 * margin);
  }
  brush.globalCompositeOperation = 'source-atop';
  brush.fillRect(0, 0, w, h);
  const paper = scene.textures.get(paperKey).getSourceImage() as HTMLImageElement;
  brush.globalAlpha = surface === 'label' || surface === 'button' ? .68 : 1;
  drawPaperGrain(brush, paper, w, h, paperOrigin.x, paperOrigin.y);
  brush.restore();
}
