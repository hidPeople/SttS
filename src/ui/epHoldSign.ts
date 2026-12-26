import type Phaser from 'phaser';
import { liquidWave } from './ribbonMotion';
import { epHoldFill } from '../models/epHold';
import { GAME_FONT } from './fonts';

const SCALE = 4;
const SIZE = 36;
const RADIUS = 15;

function octagon(ctx: CanvasRenderingContext2D, r: number): void {
  const inset = r * (Math.SQRT2 - 1);
  ctx.beginPath();
  ctx.moveTo(-inset, -r);
  ctx.lineTo(inset, -r);
  ctx.lineTo(r, -inset);
  ctx.lineTo(r, inset);
  ctx.lineTo(inset, r);
  ctx.lineTo(-inset, r);
  ctx.lineTo(-r, inset);
  ctx.lineTo(-r, -inset);
  ctx.closePath();
}

/** Small enamel badge. Keep the full-resolution face for the perspective fold. */
export class EpHoldSign {
  private readonly face = document.createElement('canvas');
  private readonly texture: Phaser.Textures.CanvasTexture;
  readonly image: Phaser.GameObjects.Image;
  private amount = -1;
  private maxEp = 0;
  private armed = false;

  constructor(private scene: Phaser.Scene, key: string, x: number, private readonly y: number) {
    this.face.width = this.face.height = SIZE * SCALE;
    this.texture = scene.textures.createCanvas(key, this.face.width, this.face.height)!;
    this.image = scene.add.image(x + RADIUS - 4, y, this.texture).setScale(1 / SCALE).setDepth(5);
  }

  show(amount: number, maxEp: number, armed: boolean): void {
    if (amount === this.amount && maxEp === this.maxEp && armed === this.armed) return;
    this.armed = armed;
    this.amount = amount;
    this.maxEp = maxEp;
    if (!amount) this.shake(0);
    const c = this.face.getContext('2d')!;
    c.setTransform(SCALE, 0, 0, SCALE, this.face.width / 2, this.face.height / 2);
    c.clearRect(-18, -18, SIZE, SIZE);
    c.lineJoin = 'round';
    octagon(c, RADIUS);
    // Cache the lettering, enamel and outlines independently of the liquid.
    c.lineWidth = 2.4;
    c.strokeStyle = '#642044';
    c.stroke();
    c.save();
    c.clip();
    const sheen = c.createLinearGradient(-4, -15, 3, 15);
    sheen.addColorStop(0, '#ffffff66');
    sheen.addColorStop(.41, '#ffffff12');
    sheen.addColorStop(.42, '#ffffff00');
    sheen.addColorStop(1, '#57082a40');
    c.fillStyle = sheen;
    c.fill();
    c.restore();
    octagon(c, 13.4);
    c.strokeStyle = '#fff0fa';
    c.lineWidth = 1.25;
    c.stroke();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.strokeStyle = '#702047';
    c.fillStyle = '#fffaff';
    const label = (text: string, font: string, outline: number) => {
      c.font = font;
      c.lineWidth = outline;
      c.strokeText(text, 0, .8, 24);
      c.fillText(text, 0, .8, 24);
    };
    if (armed || !amount) label('STOP', '900 11px Arial, sans-serif', 1.6);
    if (amount) label(String(amount), `17px ${GAME_FONT}`, 2.4);
    this.image.setAlpha(1);
    this.surface(0, 0);
  }

  shake(offset: number): void {
    this.image.y = this.y + (this.amount > 0 ? offset : 0);
  }

  surface(time: number, lift: number): void {
    if (this.amount < 0) return;
    const c = this.texture.context;
    const half = this.face.width / 2;
    c.clearRect(0, 0, this.face.width, this.face.height);
    c.save();
    c.setTransform(SCALE, 0, 0, SCALE, half, half);
    octagon(c, RADIUS);
    c.clip();
    c.fillStyle = '#d673a4';
    c.fill();
    if (this.amount > 0) {
      const fill = epHoldFill(this.amount, this.maxEp);
      const level = RADIUS * (1 - 2 * fill);
      const amplitude = Math.min(1, fill * 12, (1 - fill) * 12);
      c.beginPath();
      c.moveTo(-RADIUS, RADIUS);
      for (let i = 0; i <= 8; ++i) {
        c.lineTo(RADIUS * (i / 4 - 1), level - amplitude * (liquidWave(time, i) + lift));
      }
      c.lineTo(RADIUS, RADIUS);
      c.fillStyle = '#bc095c';
      c.fill();
      c.strokeStyle = '#ff77af';
      c.lineWidth = .75;
      c.stroke();
    }
    c.restore();
    c.drawImage(this.face, 0, 0);
    this.texture.refresh();
  }

  fold(progress: number): void {
    if (this.amount !== -1) {
      this.shake(0);
      // Freeze the current animated face for the perspective projection.
      const snapshot = this.face.getContext('2d')!;
      snapshot.setTransform(1, 0, 0, 1, 0, 0);
      snapshot.clearRect(0, 0, this.face.width, this.face.height);
      snapshot.drawImage(this.texture.canvas, 0, 0);
      this.amount = -1;
    }
    const c = this.texture.context;
    const size = this.face.width;
    c.clearRect(0, 0, size, size);
    const angle = progress * progress * Math.PI / 2;
    // Project strips away from the viewer, keeping the bottom edge hinged.
    for (let i = 0; i < SIZE; i++) {
      const distance = (SIZE - i) / SIZE;
      const scale = 1 / (1 + .65 * distance * Math.sin(angle));
      const width = size * scale;
      const y = size * (1 - distance * scale * Math.cos(angle));
      c.drawImage(this.face, 0, i * SCALE, size, SCALE,
        (size - width) / 2, y, width, SCALE * scale * scale * Math.cos(angle) + .75);
    }
    this.image.setAlpha(1 - progress ** 3);
    this.texture.refresh();
  }

  setVisible(visible: boolean): void { this.image.setVisible(visible); }
  destroy(): void {
    this.image.destroy();
    this.scene.textures.remove(this.texture.key);
  }
}
