import Phaser from 'phaser';
import { playSe } from '../platform/soundEffects';
import { statusApplicationSound, type SoundCue } from '../data/soundEffects';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import type { StatusEffect } from '../models/types';
import { localizeGameText } from '../models/gameText';
import { statusLabelTone } from '../models/statusLabel';
import { BATTLE_EFFECT_FONT } from './fonts';
import { ignorePortraitHoverOcclusion } from './portraitHover';

export const STATUS_LABEL_COLORS = { pink: '#ce3986', red: '#bf3039', blue: '#397ab6' };
const ENTER_MS = 420, HOLD_MS = 300, EXIT_MS = 320;
const CONNECTION_REVEAL_OFFSET_X = 32;
const CONNECTION_OVERSHOOT = 0.045;
const CONNECTION_TIMING = { approach: 105, resistance: 250, breakthrough: 110, rebound: 180 };
const CONNECTION_ENTER_MS = Object.values(CONNECTION_TIMING).reduce((sum, ms) => sum + ms, 0);
type Anchor = { x: number; y: number; direction?: -1 | 1; left?: number; right?: number };

function smoothStep(p: number): number {
  return p * p * (3 - 2 * p);
}

function connectionRevealEase(t: number): number {
  const { approach, resistance, breakthrough, rebound } = CONNECTION_TIMING;
  let ms = t * CONNECTION_ENTER_MS;
  if (ms < approach) return ms / approach / 3;
  ms -= approach;
  if (ms < resistance) {
    const p = ms / resistance;
    // Keep creeping forward; add one short push in the middle before slowing again.
    const push = smoothStep(Math.max(0, Math.min(1, (p - 0.34) / 0.32)));
    return 1 / 3 + (0.42 - 1 / 3) * p * (2 - p) + 0.08 * push;
  }
  ms -= resistance;
  if (ms < breakthrough) return 0.5 + (0.5 + CONNECTION_OVERSHOOT) * smoothStep(ms / breakthrough);
  return 1 + CONNECTION_OVERSHOOT * (1 - smoothStep((ms - breakthrough) / rebound));
}

export function statusLabelAnchor(region: { x: number; y: number; width: number; height: number }): Anchor {
  return { x: region.x + region.width / 2, y: region.y + region.height / 3 };
}

/** Collect one frame of simultaneous applications before sorting; later batches stay in arrival order. */
export class StatusLabels<T> {
  private batch: { owner: T; id: StatusEffect; played?: SoundCue }[] = [];
  private queue: { owner: T; id: StatusEffect; played?: SoundCue }[] = [];
  private spacing?: Phaser.Time.TimerEvent;

  constructor(private scene: Phaser.Scene, private anchor: (owner: T, id: StatusEffect) => Anchor | undefined,
    private options: { size?: number; depth?: number; onIdle?: () => void } = {}) {
    scene.events.once('shutdown', () => {
      scene.events.off('postupdate', this.flush, this);
      this.batch = [];
      this.queue = [];
    });
  }

  add(owner: T, id: StatusEffect, played?: SoundCue): boolean {
    if (STATUS_DESCRIPTIONS[id].visuals?.appliedLabel === 'hidden') return false;
    if (!this.batch.length) this.scene.events.once('postupdate', this.flush, this);
    this.batch.push({ owner, id, played });
    return true;
  }

  private flush(): void {
    this.batch.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    this.queue.push(...this.batch);
    this.batch.length = 0;
    if (!this.spacing) this.next();
  }

  private next(): void {
    this.spacing = undefined;
    while (this.queue.length) {
      const { owner, id, played } = this.queue.shift()!;
      const point = this.anchor(owner, id);
      const tone = statusLabelTone(id);
      if (!point || !tone) continue;
      const enterMs = point.direction ? CONNECTION_ENTER_MS : ENTER_MS;
      const sound = statusApplicationSound(id, STATUS_DESCRIPTIONS[id], tone);
      if (sound !== played) playSe(sound);
      this.show(localizeGameText(STATUS_DESCRIPTIONS[id].name), STATUS_LABEL_COLORS[tone], point, enterMs);
      this.spacing = this.scene.time.delayedCall(enterMs + HOLD_MS + EXIT_MS, () => this.next());
      return;
    }
    if (!this.batch.length) this.options.onIdle?.();
  }

  private show(name: string, color: string, point: Anchor, enterMs: number): void {
    const scene = this.scene;
    const text = scene.add.text(point.x, point.y, name, {
      fontFamily: BATTLE_EFFECT_FONT, fontSize: 41 * (this.options.size ?? 1), fontStyle: 'bold', color, stroke: '#fff6fa', strokeThickness: 5 * (this.options.size ?? 1),
    }).setDepth(this.options.depth ?? 2601);
    ignorePortraitHoverOcclusion(text);
    const { width, height } = scene.scale;
    const minX = Math.max(0, point.left ?? 0) + 4;
    const maxX = Math.min(width, point.right ?? width) - 4;
    const y = Phaser.Math.Clamp(point.y, 68, height - 24);
    let endX = point.x, endY = y;
    if (point.direction) {
      // Offset the reveal against the travel direction to keep the resting name closer to the body point.
      const left = point.direction < 0;
      const x = Phaser.Math.Clamp(point.x - point.direction * CONNECTION_REVEAL_OFFSET_X, minX + 1, maxX - 1);
      text.setOrigin(left ? 0 : 1, 0.5).setPosition(x, y);
      const visibleWidth = left ? x - minX : maxX - x;
      text.setScale(Math.min(1, visibleWidth / (Math.max(1, text.width) * (1 + CONNECTION_OVERSHOOT))));
      endX = x + point.direction * text.displayWidth;
      const clip = scene.add.graphics().setVisible(false).fillStyle(0xffffff)
        .fillRect(left ? minX : x, 0, visibleWidth, height);
      const mask = clip.createGeometryMask();
      text.setMask(mask);
      text.once('destroy', () => { mask.destroy(); clip.destroy(); });
    } else {
      text.setScale(Math.min(1, (maxX - minX) / Math.max(1, text.width)));
      const half = text.displayWidth / 2;
      endX = Phaser.Math.Clamp(point.x, minX + half, maxX - half);
      text.setOrigin(0.5).setPosition(endX, y).setAlpha(0);
      endY -= 28;
    }
    scene.tweens.chain({ targets: text, tweens: [
      { x: endX, y: endY, alpha: 1, duration: enterMs, ease: point.direction ? connectionRevealEase : 'Sine.easeOut' },
      { y: endY - 42, alpha: 0, delay: HOLD_MS, duration: EXIT_MS, ease: 'Sine.easeIn' },
    ], onComplete: () => text.destroy() });
  }
}
