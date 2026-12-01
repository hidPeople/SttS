import Phaser from 'phaser';
import { CRAYON_ANIMATION } from '../data/ui';
import layout from './assets/end-turn-brush.json';
import sheetUrl from './assets/end-turn-brush.webp';

const sheetKey = 'end-turn-brush-sheet';
const lastFrame = layout.frames - 1;
const palette = Object.keys(layout.colors);
let surfaceId = 0;

export function preloadEndTurnPaint(scene: Phaser.Scene): void {
  if (!scene.textures.exists(sheetKey)) scene.load.image(sheetKey, sheetUrl);
}

/** Blend baked brush frames into one button-sized texture only while the state changes. */
export class EndTurnPaint extends Phaser.GameObjects.Image {
  private readonly sheet: HTMLImageElement;
  private readonly surface: Phaser.Textures.CanvasTexture;
  private readonly recentShapes: number[] = [];
  private fromShape = this.pickShape();
  private toShape = this.fromShape;
  private fromEnabled = false;
  private toEnabled = false;
  private enabled = false;
  private hovered = false;
  private motion?: Phaser.Tweens.Tween;
  private readonly cursor = { fraction: 1 };
  private paintedFrame = -1;

  constructor(scene: Phaser.Scene) {
    const key = 'end-turn-paint-' + surfaceId++;
    const texture = scene.textures.createCanvas(key, layout.width, layout.height)!;
    super(scene, 0, 0, key);
    this.surface = texture;
    this.sheet = scene.textures.get(sheetKey).getSourceImage() as HTMLImageElement;
    scene.add.existing(this);
    this.paint();
    this.once('destroy', () => {
      this.motion?.stop();
      scene.textures.remove(key);
    });
  }

  setHovered(hovered: boolean): void {
    if (hovered === this.hovered) return;
    this.hovered = hovered;
    if (this.enabled) this.paint();
  }

  private pickShape(): number {
    // Alternating gold and grey should not bring back last turn's gold silhouette.
    const choices = Array.from({ length: layout.variants }, (_, i) => i)
      .filter(shape => !this.recentShapes.includes(shape));
    const shape = choices[crypto.getRandomValues(new Uint32Array(1))[0] % choices.length];
    this.recentShapes.push(shape);
    if (this.recentShapes.length > Math.min(3, layout.variants - 1)) this.recentShapes.shift();
    return shape;
  }

  setEnabled(enabled: boolean): void {
    if (enabled === this.enabled) return;
    const wasMoving = Boolean(this.motion);
    this.motion?.stop();
    this.motion = undefined;
    if (!wasMoving) {
      this.fromShape = this.cursor.fraction === 1 ? this.toShape : this.fromShape;
      this.fromEnabled = this.enabled;
      this.toShape = this.pickShape();
      this.toEnabled = enabled;
      this.cursor.fraction = 0;
    }
    this.enabled = enabled;
    // A second change during a wipe retraces that same pair without a jump.
    const destination = enabled === this.toEnabled ? 1 : 0;
    const duration = Math.abs(destination - this.cursor.fraction) * CRAYON_ANIMATION.redrawDuration * 1000;
    if (!(duration > 0)) {
      this.cursor.fraction = destination;
      this.paint();
      return;
    }
    this.paint();
    this.motion = this.scene.tweens.add({
      targets: this.cursor, fraction: destination, duration, ease: 'Linear',
      onUpdate: () => {
        if (Math.round(this.cursor.fraction * lastFrame) !== this.paintedFrame) this.paint();
      },
      onComplete: () => { this.motion = undefined; },
    });
  }

  private paint(): void {
    const ctx = this.surface.context;
    const frame = Math.round(this.cursor.fraction * lastFrame);
    this.paintedFrame = frame;
    const stamp = (shape: number, enabled: boolean, index: number) => {
      const color = this.hovered && this.enabled ? 'hover' : enabled ? 'enabled' : 'disabled';
      const group = shape * palette.length + palette.indexOf(color);
      const row = group * Math.ceil(layout.frames / layout.columns) + Math.floor(index / layout.columns);
      ctx.drawImage(this.sheet, (index % layout.columns) * layout.width, row * layout.height,
        layout.width, layout.height, 0, 0, layout.width, layout.height);
    };
    ctx.clearRect(0, 0, layout.width, layout.height);
    if (frame < lastFrame) {
      stamp(this.fromShape, this.fromEnabled, lastFrame);
      ctx.globalCompositeOperation = 'destination-out';
      stamp(this.fromShape, this.fromEnabled, frame);
      ctx.globalCompositeOperation = 'source-over';
    }
    stamp(this.toShape, this.toEnabled, frame);
    this.surface.refresh();
  }
}
