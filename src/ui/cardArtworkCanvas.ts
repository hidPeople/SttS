import type { CardArtwork, CardRarityFinish, CARD_FRAME } from '../data/cardAppearance';
import type { cardArtworkPlacement } from '../models/cardArtworkGeometry';

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
type Frame = typeof CARD_FRAME;
type Pose = ReturnType<typeof cardArtworkPlacement>;

// Only the ambient background uses a small colour pyramid. The illustration
// itself is always drawn from the full-resolution image.
const colours = new WeakMap<HTMLImageElement, ImageData[]>();
function colourPyramid(image: HTMLImageElement): ImageData[] {
  const existing = colours.get(image);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, 128, 128);
  const levels: ImageData[] = [];
  for (let n = 128; n >= 1; n /= 2) {
    levels.push(ctx.getImageData(0, 0, n, n));
    if (n > 1) {
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(canvas, 0, 0, n, n, 0, 0, n / 2, n / 2);
    }
  }
  // Transparent margins borrow colour from progressively larger neighbourhoods.
  for (let i = levels.length - 2; i >= 0; i--) {
    const { width: n, data } = levels[i], parent = levels[i + 1].data;
    for (let p = 0; p < n * n; p++) {
      if (data[p * 4 + 3]) continue;
      const q = Math.floor(p / (2 * n)) * (n / 2) + ((p % n) >> 1);
      data.set(parent.subarray(q * 4, q * 4 + 4), p * 4);
    }
  }
  colours.set(image, levels);
  return levels;
}

function sample(level: ImageData, u: number, v: number, channel: number): number {
  const { width: n, data } = level;
  const x = Math.max(0, Math.min(n - 1, u * n - 0.5)), y = Math.max(0, Math.min(n - 1, v * n - 0.5));
  const left = Math.floor(x), top = Math.floor(y), dx = x - left, dy = y - top;
  const p = (top * n + left) * 4 + channel, q = left + 1 < n ? p + 4 : p;
  const row = top + 1 < n ? n * 4 : 0;
  return (data[p] * (1 - dx) + data[q] * dx) * (1 - dy)
    + (data[p + row] * (1 - dx) + data[q + row] * dx) * dy;
}

// Invert the foreground transform, project rays from the image centre onto
// its edges and blend adjacent resolutions continuously with distance.
function diffuseBackground(image: HTMLImageElement, width: number, height: number, pose: Pose, flip: boolean, fade: number) {
  const levels = colourPyramid(image);
  const canvas = document.createElement('canvas');
  const cols = canvas.width = Math.ceil(width / 2), rows = canvas.height = Math.ceil(height / 2);
  const ctx = canvas.getContext('2d')!, pixels = ctx.createImageData(cols, rows);
  const cos = Math.cos(pose.radians), sin = Math.sin(pose.radians);
  const w = image.naturalWidth * pose.scale, h = image.naturalHeight * pose.scale;
  const density = levels[0].width / Math.min(w, h);
  // Keep local colour even far from a tiny image instead of converging on a single average.
  const maxBlur = levels[0].width / 4;
  for (let y = 0; y < rows; y++) {
    const dy = ((y + 0.5) / rows - 0.5) * height - pose.y;
    for (let x = 0; x < cols; x++) {
      const dx = ((x + 0.5) / cols - 0.5) * width - pose.x;
      const u = ((dx * cos + dy * sin) * (flip ? -1 : 1) + pose.focusX * pose.scale) / w - 0.5;
      const v = ((dy * cos - dx * sin) + pose.focusY * pose.scale) / h - 0.5;
      const t = 1 / Math.max(1, Math.abs(u) * 2, Math.abs(v) * 2);
      const distance = Math.hypot(u * w, v * h) * (1 - t);
      const blur = (3 + fade * 0.3 + distance * 0.55) * density;
      const level = Math.log2(Math.max(1, maxBlur / (1 + maxBlur / blur)));
      const lo = Math.floor(level), hi = Math.ceil(level), mix = level - lo;
      const p = (y * cols + x) * 4;
      for (let c = 0; c < 3; c++) {
        const a = sample(levels[lo], u * t + 0.5, v * t + 0.5, c);
        const b = sample(levels[hi], u * t + 0.5, v * t + 0.5, c);
        pixels.data[p + c] = a + (b - a) * mix;
      }
      pixels.data[p + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** Pure canvas drawing shared by Phaser's baked textures and the external editor. */
export function drawCardFrame(ctx: CanvasRenderingContext2D, width: number, height: number, frame: Frame, finish: CardRarityFinish): void {
  ctx.save();
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  for (const [stop, color] of [[0, finish.shadow], [0.18, finish.base], [0.32, finish.highlight], [0.44, finish.base], [0.7, finish.shadow], [0.86, finish.highlight], [1, finish.base]]) gradient.addColorStop(stop, css(color));
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.roundRect(0, 0, width, height, frame.cornerRadius); ctx.fill();
  const inset = frame.rimWidth;
  ctx.fillStyle = css(frame.background);
  ctx.beginPath(); ctx.roundRect(inset, inset, width - inset * 2, height - inset * 2, frame.cornerRadius); ctx.fill();
  ctx.restore();
}

export function drawCardArtwork(ctx: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number, frame: Frame, art: CardArtwork, pose: Pose): void {
  ctx.save();
  const inset = frame.rimWidth + frame.decorationWidth / 2;
  ctx.beginPath();
  ctx.roundRect(inset, inset, width - inset * 2, height - inset * 2, Math.max(0, frame.cornerRadius - frame.decorationWidth / 2));
  ctx.clip();
  ctx.save();
  ctx.translate(width / 2 + pose.x, height / 2 + pose.y);
  ctx.rotate(pose.radians); ctx.scale(art.flipX ? -pose.scale : pose.scale, pose.scale); ctx.translate(-pose.focusX, -pose.focusY);
  const w = image.naturalWidth, h = image.naturalHeight;
  ctx.drawImage(image, 0, 0);
  const fade = Math.min(w / 2, h / 2, Math.max(0, art.edgeFade ?? frame.imageEdgeFade) / pose.scale);
  if (fade > 0) {
    ctx.globalCompositeOperation = 'destination-out';
    for (const [x1, y1, x2, y2, x, y, fw, fh] of [
      [0, 0, fade, 0, 0, 0, fade, h], [w, 0, w - fade, 0, w - fade, 0, fade, h],
      [0, 0, 0, fade, 0, 0, w, fade], [0, h, 0, h - fade, 0, h - fade, w, fade],
    ]) {
      const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
      gradient.addColorStop(0, 'rgba(0,0,0,1)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient; ctx.fillRect(x, y, fw, fh);
    }
  }
  ctx.restore();
  if (art.edgeMode === 'diffuse') {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(diffuseBackground(image, width, height, pose, !!art.flipX, fade * pose.scale), 0, 0, width, height);
  }
  ctx.restore();
}
