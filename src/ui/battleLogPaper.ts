import Phaser from 'phaser';
import { clipTipReveal, normalTipRevealMs, tipRevealFront, tipRevealSlope } from './tipReveal';

const resolution = 2;
const activateDurationMs = 220;
const rimHeight = 8; // Contains the entire hand-drawn top edge at its natural size.
let nextTexture = 0;

// The original dark normal-Tips paper, painted once at maximum height.
function paintPaper(canvas: HTMLCanvasElement, inactive: HTMLCanvasElement, width: number, height: number): Path2D {
  canvas.width = width * resolution;
  canvas.height = height * resolution;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(resolution, resolution);
  let seed = 48271;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const corners = [[3, 3], [width - 3, 3], [width - 3, height - 3], [3, height - 3]];
  const outline = new Path2D();
  const topLine = new Path2D();
  corners.forEach(([x, y], side) => {
    const [endX, endY] = corners[(side + 1) % 4];
    const steps = Math.ceil(Math.hypot(endX - x, endY - y) / 9);
    for (let i = 0; i < steps; i++) {
      const wobble = (random() - 0.5) * 3.2;
      const px = x + (endX - x) * i / steps + (side % 2 ? wobble : 0);
      const py = y + (endY - y) * i / steps + (side % 2 ? 0 : wobble);
      if (side === 0 && i === 0) outline.moveTo(px, py);
      else outline.lineTo(px, py);
      if (side === 0 && i === 0) topLine.moveTo(px, py);
      else if (side === 0 || (side === 1 && i === 0)) topLine.lineTo(px, py);
    }
  });
  outline.closePath();
  ctx.save();
  ctx.clip(outline);
  ctx.fillStyle = '#302934';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(197,166,193,.105)';
  for (let x = -height * tipRevealSlope; x < width; x += 3 + random() * 2.4) {
    ctx.lineWidth = 0.6 + random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, height);
    ctx.lineTo(x + height * tipRevealSlope, 0);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(232,208,221,.14)';
  for (let i = 0; i < width * height / 18; i++) ctx.fillRect(random() * width, random() * height, 0.5 + random(), 0.7);
  ctx.restore();

  // Both states use the same paper grain. Only the rim has a different opacity.
  inactive.width = canvas.width;
  inactive.height = canvas.height;
  const inactiveCtx = inactive.getContext('2d')!;
  inactiveCtx.drawImage(canvas, 0, 0);
  inactiveCtx.scale(resolution, resolution);
  inactiveCtx.globalAlpha = 0.6;
  for (const edge of [ctx, inactiveCtx]) {
    edge.strokeStyle = '#957e92';
    edge.lineWidth = 1.7;
    edge.lineJoin = 'round';
    edge.stroke(outline);
  }
  return topLine;
}

export class BattleLogPaper {
  readonly image: Phaser.GameObjects.Image;
  readonly topEdge: Phaser.GameObjects.Image;
  private paper = document.createElement('canvas');
  private inactivePaper = document.createElement('canvas');
  private previous = document.createElement('canvas');
  private texture: Phaser.Textures.CanvasTexture;
  private edgeTexture: Phaser.Textures.CanvasTexture;
  private rim = document.createElement('canvas');
  private previousRim = document.createElement('canvas');
  private topLine: Path2D;
  private topFill: Path2D;
  private height = 0;
  private transitionHeight = 0;
  private active = false;
  private progress = 1;
  private initialFocus = new Float32Array(0);
  private tween?: Phaser.Tweens.Tween;

  constructor(private scene: Phaser.Scene, private width: number, height: number, maxHeight: number, private updateTextAlpha: () => void) {
    // The extra strip keeps the stock's original top border outside every viewport.
    this.topLine = paintPaper(this.paper, this.inactivePaper, width, maxHeight + rimHeight);
    this.previous.width = this.paper.width;
    this.previous.height = this.paper.height;
    this.texture = scene.textures.createCanvas('battle-log-paper-' + nextTexture++, this.paper.width, this.paper.height)!;
    this.image = scene.add.image(0, 0, this.texture.key).setOrigin(0);
    this.image.setDisplaySize(width, maxHeight + rimHeight);
    this.edgeTexture = scene.textures.createCanvas(this.texture.key + '-edge', this.paper.width, rimHeight * resolution)!;
    this.rim.width = this.previousRim.width = this.paper.width;
    this.rim.height = this.previousRim.height = rimHeight * resolution;
    this.topEdge = scene.add.image(0, 0, this.edgeTexture.key).setOrigin(0);
    this.topEdge.setDisplaySize(width, rimHeight);
    this.topFill = new Path2D(this.topLine);
    this.topFill.lineTo(width, 3);
    this.topFill.lineTo(width, rimHeight);
    this.topFill.lineTo(0, rimHeight);
    this.topFill.lineTo(0, 3);
    this.topFill.closePath();
    this.draw();
    this.resize(height);
    this.image.once('destroy', () => {
      this.tween?.remove();
      scene.textures.remove(this.texture.key);
      scene.textures.remove(this.edgeTexture.key);
    });
  }

  resize(height: number): void {
    if (height === this.height) return;
    this.height = height;
    const offset = this.image.displayHeight - height;
    this.image.setY(-offset);
    this.image.setCrop(0, (offset + rimHeight) * resolution, this.paper.width, (height - rimHeight) * resolution);
    this.drawTopEdge();
  }

  focusAt(y: number): number {
    const target = Number(this.active);
    if (this.progress === 1) return target;
    const distanceFromBottom = this.height - y;
    const row = Phaser.Math.Clamp(Math.round(distanceFromBottom), 0, this.initialFocus.length - 1);
    const front = tipRevealFront(this.width, this.transitionHeight, this.progress) - tipRevealSlope * distanceFromBottom;
    const covered = Phaser.Math.Clamp(front / this.width, 0, 1);
    return this.initialFocus[row] + (target - this.initialFocus[row]) * covered;
  }

  setActive(active: boolean): void {
    if (active === this.active) return;
    this.tween?.remove();
    // Start from the visible frame, even when the player reverses an unfinished wipe.
    const previous = this.previous.getContext('2d')!;
    previous.clearRect(0, 0, this.previous.width, this.previous.height);
    previous.drawImage(this.texture.canvas, 0, 0);
    const prevRim = this.previousRim.getContext('2d')!;
    prevRim.clearRect(0, 0, this.rim.width, this.rim.height);
    prevRim.drawImage(this.rim, 0, 0);
    this.initialFocus = Float32Array.from({ length: this.image.displayHeight + 1 }, (_, distance) => this.focusAt(this.height - distance));
    this.transitionHeight = this.height;
    this.active = active;
    this.progress = 0;
    this.tween = this.scene.tweens.addCounter({ from: 0, to: 1, duration: active ? activateDurationMs : normalTipRevealMs,
      onUpdate: tween => {
        this.progress = tween.getValue() ?? 0;
        this.draw();
        this.updateTextAlpha();
      },
    });
  }

  private draw(): void {
    const ctx = this.texture.context;
    const height = this.paper.height / resolution;
    ctx.save();
    ctx.scale(resolution, resolution);
    ctx.clearRect(0, 0, this.width, height);
    if (this.progress < 1) {
      ctx.drawImage(this.previous, 0, 0, this.width, height);
      // Keep the wave anchored to the bottom even if resized mid-transition.
      const extent = this.width + tipRevealSlope * height + 20;
      const progress = (tipRevealFront(this.width, this.transitionHeight, this.progress) + 10) / extent;
      clipTipReveal(ctx, this.width, height, progress, 'bottomRight');
      ctx.clearRect(0, 0, this.width, height);
    }
    ctx.globalAlpha = this.active ? 0.86 : 0.5;
    ctx.drawImage(this.active ? this.paper : this.inactivePaper, 0, 0, this.width, height);
    ctx.restore();
    this.texture.refresh();
    if (this.height) this.drawTopEdge();
  }

  private drawTopEdge(): void {
    const ctx = this.edgeTexture.context;
    ctx.save();
    ctx.scale(resolution, resolution);
    ctx.clearRect(0, 0, this.width, rimHeight);
    ctx.save();
    ctx.clip(this.topFill);
    // Sample the very same rows that would be visible underneath this moving rim.
    const sourceY = this.paper.height - this.height * resolution;
    ctx.drawImage(this.texture.canvas, 0, sourceY, this.paper.width, rimHeight * resolution, 0, 0, this.width, rimHeight);
    ctx.restore();
    const ink = this.rim.getContext('2d')!;
    ink.save();
    ink.scale(resolution, resolution);
    ink.clearRect(0, 0, this.width, rimHeight);
    if (this.progress < 1) {
      ink.drawImage(this.previousRim, 0, 0, this.width, rimHeight);
      const front = tipRevealFront(this.width, this.transitionHeight, this.progress) - tipRevealSlope * (this.height - rimHeight);
      const localProgress = (front + 10) / (this.width + tipRevealSlope * rimHeight + 20);
      clipTipReveal(ink, this.width, rimHeight, localProgress, 'bottomRight');
      ink.clearRect(0, 0, this.width, rimHeight);
    }
    ink.lineWidth = 1.7;
    ink.lineJoin = 'round';
    ink.strokeStyle = '#957e92';
    ink.globalAlpha = this.active ? 0.86 : 0.5 * 0.6;
    ink.stroke(this.topLine);
    ink.restore();
    ctx.drawImage(this.rim, 0, 0, this.width, rimHeight);
    ctx.restore();
    this.edgeTexture.refresh();
  }
}
