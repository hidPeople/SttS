import type Phaser from 'phaser';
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

  constructor(private scene: Phaser.Scene, key: string, x: number, y: number) {
    this.face.width = this.face.height = SIZE * SCALE;
    this.texture = scene.textures.createCanvas(key, this.face.width, this.face.height)!;
    this.image = scene.add.image(x + RADIUS - 4, y, this.texture).setScale(1 / SCALE).setDepth(5);
  }

  show(amount: number, maxEp: number, armed: boolean): void {
    if (amount === this.amount && maxEp === this.maxEp && armed === this.armed) return;
    this.armed = armed;
    this.amount = amount;
    this.maxEp = maxEp;
    const c = this.face.getContext('2d')!;
    c.setTransform(SCALE, 0, 0, SCALE, this.face.width / 2, this.face.height / 2);
    c.clearRect(-18, -18, SIZE, SIZE);
    c.lineJoin = 'round';
    octagon(c, RADIUS);
    c.fillStyle = '#d673a4';
    c.fill();
    c.lineWidth = 2.4;
    c.strokeStyle = '#642044';
    c.stroke();
    c.save();
    c.clip();
    if (amount > 0) {
      const level = RADIUS * (1 - 2 * epHoldFill(amount, maxEp));
      c.fillStyle = '#bc095c';
      c.fillRect(-RADIUS, level, SIZE, SIZE);
      c.fillStyle = '#ff77af';
      c.fillRect(-RADIUS, level, SIZE, .75);
    }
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
    const out = this.texture.context;
    out.clearRect(0, 0, this.face.width, this.face.height);
    out.drawImage(this.face, 0, 0);
    this.image.setAlpha(1);
    this.texture.refresh();
  }

  fold(progress: number): void {
    this.amount = -1;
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
