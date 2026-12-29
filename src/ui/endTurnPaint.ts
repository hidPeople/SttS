import { renderScale } from '../models/renderResolution';
import Phaser from 'phaser';
import { CRAYON_ANIMATION } from '../data/ui';
import layout from '../../assets/ui/end-turn-brush.json';
import { crayonArtwork, drawCrayon } from './crayonMaterial';

const lastFrame = layout.frames - 1;
let surfaceId = 0;
const newShape = (previous?: ReturnType<typeof crayonArtwork>) =>
  crayonArtwork(layout.width, layout.height, 'button', previous?.paperOrigin, renderScale);

/** Keep the two stroke layouts so an interrupted repaint can reverse without generating another shape. */
export class EndTurnPaint extends Phaser.GameObjects.Image {
  private readonly surface: Phaser.Textures.CanvasTexture;
  private fromShape = newShape();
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
    const texture = scene.textures.createCanvas(key, Math.ceil(layout.width * renderScale), Math.ceil(layout.height * renderScale))!;
    super(scene, 0, 0, key);
    this.setDisplaySize(layout.width, layout.height);
    this.surface = texture;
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

  setEnabled(enabled: boolean): void {
    if (enabled === this.enabled) return;
    const wasMoving = Boolean(this.motion);
    this.motion?.stop();
    this.motion = undefined;
    if (!wasMoving) {
      this.fromShape = this.cursor.fraction === 1 ? this.toShape : this.fromShape;
      this.fromEnabled = this.enabled;
      this.toShape = newShape(this.fromShape);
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
    const stamp = (shape: ReturnType<typeof newShape>, enabled: boolean, index: number) => {
      const color = enabled ? (this.hovered ? 'hover' : 'enabled') : 'disabled';
      drawCrayon(this.scene, ctx, shape, layout.colors[color], index / lastFrame);
    };
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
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
