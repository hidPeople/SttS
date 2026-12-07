import Phaser from 'phaser';
import { clipTipReveal, normalTipRevealMs, tipRevealFront, tipRevealSlope } from './tipReveal';

const resolution = 2;
const activateDurationMs = 220;
const rimHeight = 12;
const rollPadding = 4; // Room for the curled ends beyond both irregular sides.
let nextTexture = 0;

// The original dark normal-Tips paper, painted once at maximum height.
function paintPaper(canvas: HTMLCanvasElement, inactive: HTMLCanvasElement, width: number, height: number): void {
  canvas.width = width * resolution;
  canvas.height = height * resolution;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(resolution, resolution);
  let seed = 48271;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const corners = [[3, 3], [width - 3, 3], [width - 3, height - 3], [3, height - 3]];
  const outline = new Path2D();
  corners.forEach(([x, y], side) => {
    const [endX, endY] = corners[(side + 1) % 4];
    const steps = Math.ceil(Math.hypot(endX - x, endY - y) / 9);
    for (let i = 0; i < steps; i++) {
      const wobble = (random() - 0.5) * 3.2;
      const px = x + (endX - x) * i / steps + (side % 2 ? wobble : 0);
      const py = y + (endY - y) * i / steps + (side % 2 ? 0 : wobble);
      if (side === 0 && i === 0) outline.moveTo(px, py);
      else outline.lineTo(px, py);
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
}

// Coordinates are local to the padded strip. The paper meets the underside of
// the roll along its entire arc, including where the vertical edges wobble.
function paintRoll(canvas: HTMLCanvasElement, radius: number): Path2D {
  const width = canvas.width / resolution;
  const left = 3, right = width - 3, mid = width / 2;
  const axisY = 6, bow = 2.4, endRadius = radius * 0.48;
  const upper = axisY - radius, lower = axisY + radius;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(resolution, resolution);
  ctx.clearRect(0, 0, width, rimHeight);
  const tube = new Path2D();
  tube.moveTo(left, upper);
  tube.quadraticCurveTo(mid, upper - bow, right, upper);
  tube.ellipse(right, axisY, endRadius, radius, 0, -Math.PI / 2, Math.PI / 2);
  tube.quadraticCurveTo(mid, lower - bow, left, lower);
  tube.ellipse(left, axisY, endRadius, radius, 0, Math.PI / 2, 1.5 * Math.PI);
  tube.closePath();
  const shade = ctx.createLinearGradient(0, upper - bow / 2, 0, lower);
  shade.addColorStop(0, '#665565');
  shade.addColorStop(0.32, '#877384');
  shade.addColorStop(0.65, '#5d4e5e');
  shade.addColorStop(1, '#403642');
  ctx.fillStyle = shade;
  ctx.fill(tube);
  ctx.strokeStyle = '#897588';
  ctx.lineWidth = 0.75;
  ctx.stroke(tube);

  // A broken highlight follows the bend. The spiral exposes the layers at the cut end.
  ctx.beginPath();
  ctx.moveTo(left + 3, upper + 1.1);
  ctx.quadraticCurveTo(mid, upper - bow + 1.1, right - 4, upper + 1.1);
  ctx.setLineDash([19, 2, 7, 1, 31, 3]);
  ctx.strokeStyle = 'rgba(226,204,217,0.42)';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.ellipse(right, axisY, endRadius, radius, 0, 0, 2 * Math.PI);
  ctx.fillStyle = '#ad97a6';
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, angle = t * Math.PI * 2.6 - Math.PI / 2;
    const x = right + endRadius * (1 - t) * Math.cos(angle);
    const y = axisY + radius * (1 - t) * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#4c404e';
  ctx.stroke();
  ctx.restore();

  const sheet = new Path2D();
  sheet.moveTo(left, lower - 0.5);
  sheet.quadraticCurveTo(mid, lower - bow - 0.5, right, lower - 0.5);
  sheet.lineTo(right, rimHeight);
  sheet.lineTo(left, rimHeight);
  sheet.closePath();
  return sheet;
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
  private roll = document.createElement('canvas');
  private topFill!: Path2D;
  private height = 0;
  private transitionHeight = 0;
  private active = false;
  private progress = 1;
  private initialFocus = new Float32Array(0);
  private tween?: Phaser.Tweens.Tween;

  constructor(private scene: Phaser.Scene, private width: number, height: number, private minHeight: number, private maxHeight: number, private updateTextAlpha: () => void) {
    // The extra strip keeps the stock's original top border outside every viewport.
    paintPaper(this.paper, this.inactivePaper, width, maxHeight + rimHeight);
    this.previous.width = this.paper.width;
    this.previous.height = this.paper.height;
    this.texture = scene.textures.createCanvas('battle-log-paper-' + nextTexture++, this.paper.width, this.paper.height)!;
    this.image = scene.add.image(0, 0, this.texture.key).setOrigin(0);
    this.image.setDisplaySize(width, maxHeight + rimHeight);
    const rollWidth = width + 2 * rollPadding;
    this.edgeTexture = scene.textures.createCanvas(this.texture.key + '-edge', rollWidth * resolution, rimHeight * resolution)!;
    this.roll.width = this.rim.width = this.previousRim.width = rollWidth * resolution;
    this.roll.height = this.rim.height = this.previousRim.height = rimHeight * resolution;
    this.topEdge = scene.add.image(-rollPadding, 0, this.edgeTexture.key).setOrigin(0);
    this.topEdge.setDisplaySize(rollWidth, rimHeight);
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
    const wound = (this.maxHeight - height) / Math.max(1, this.maxHeight - this.minHeight);
    this.topFill = paintRoll(this.roll, 2.6 + 1.4 * wound);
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
    const rollWidth = this.roll.width / resolution;
    const ink = this.rim.getContext('2d')!;
    ink.save();
    ink.scale(resolution, resolution);
    ink.clearRect(0, 0, rollWidth, rimHeight);
    if (this.progress < 1) {
      ink.drawImage(this.previousRim, 0, 0, rollWidth, rimHeight);
      const front = tipRevealFront(this.width, this.transitionHeight, this.progress) + rollPadding - tipRevealSlope * (this.height - rimHeight);
      const localProgress = (front + 10) / (rollWidth + tipRevealSlope * rimHeight + 20);
      clipTipReveal(ink, rollWidth, rimHeight, localProgress, 'bottomRight');
      ink.clearRect(0, 0, rollWidth, rimHeight);
    }
    ink.globalAlpha = this.active ? 0.86 : 0.46;
    ink.fillRect(0, 0, rollWidth, rimHeight);
    ink.restore();
    const ctx = this.edgeTexture.context;
    ctx.save();
    ctx.scale(resolution, resolution);
    ctx.clearRect(0, 0, rollWidth, rimHeight);
    ctx.drawImage(this.rim, 0, 0, rollWidth, rimHeight);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(this.roll, 0, 0, rollWidth, rimHeight);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.clip(this.topFill);
    const sourceY = this.paper.height - this.height * resolution;
    ctx.drawImage(this.texture.canvas, 0, sourceY, this.paper.width, rimHeight * resolution, rollPadding, 0, this.width, rimHeight);
    ctx.restore();
    this.edgeTexture.refresh();
  }
}
