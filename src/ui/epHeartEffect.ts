import { renderScale } from '../models/renderResolution';
import { playSe } from '../platform/soundEffects';
import type Phaser from 'phaser';
import { EP_HEART_EFFECT, PORTRAIT_SIGIL_EFFECT } from '../data/epPresentation';
import { DEFAULT_PORTRAIT_EP_POINTS } from '../data/characterPortraits';
import { characterPortraitAssets } from '../models/portraitAssets';
import { heartBurst, heartPosition, portraitLocalPoint } from '../models/epHeartMotion';
import type { EpDamagePart, PortraitEpPointKey, PortraitPoint } from '../models/types';
import { PORTRAIT_TOUCH } from '../data/portraitTouch';
import { ignorePortraitHoverOcclusion } from './portraitHover';

const heartFiles = import.meta.glob<string>('../../assets/image/ui/heart*.png',
  { eager: true, query: '?url', import: 'default' });
const fullHearts = import.meta.glob<string>('../../assets/image/ui/fhd/heart*.png',
  { eager: true, query: '?url', import: 'default' });
// The authored URL may be absolute while Vite's glob yields a relative path.
const assetName = (url: string) => url.slice(url.lastIndexOf('/') + 1);
const fullHeartByName = new Map(Object.entries(heartFiles).map(([file, url]) =>
  [assetName(url), fullHearts[file.replace('/ui/', '/ui/fhd/')]]));
const heartTexture = (index: number) => `ep-heart-image-${index}`;
const SIGIL_TEXTURE = 'portrait-sigil';
export function preloadEpEffects(scene: Phaser.Scene): void {
  EP_HEART_EFFECT.imageSources.forEach((source, index) => {
    const full = renderScale > 1 && fullHeartByName.get(assetName(source));
    if (!scene.textures.exists(heartTexture(index))) scene.load.image(heartTexture(index), full || source);
  });
  if (!scene.textures.exists(SIGIL_TEXTURE)) scene.load.image(SIGIL_TEXTURE, PORTRAIT_SIGIL_EFFECT.source);
}

export function portraitEpOrigin(body: Phaser.GameObjects.Sprite, id: string | undefined, part: PortraitEpPointKey,
  screenRegion: { x: number; y: number; width: number; height: number },
  matrix?: Phaser.GameObjects.Components.TransformMatrix): PortraitPoint {
  const points = id ? characterPortraitAssets[id]?.epPoints : undefined;
  const point = points?.[part] ?? (part === 'B1' || part === 'B2' ? points?.B : undefined);
  if (!point) {
    const fallback = DEFAULT_PORTRAIT_EP_POINTS[part === 'B1' || part === 'B2' ? 'B' : part];
    return { x: screenRegion.x + fallback.x * screenRegion.width, y: screenRegion.y + fallback.y * screenRegion.height };
  }
  const local = portraitLocalPoint(point, body);
  const world = (matrix ?? body.getWorldTransformMatrix()).transformPoint(local.x, local.y);
  return { x: world.x, y: world.y };
}

export function portraitEpOrigins(body: Phaser.GameObjects.Sprite, id: string | undefined, part: EpDamagePart,
  screenRegion: { x: number; y: number; width: number; height: number }): PortraitPoint[] {
  return portraitEpOriginKeys([part]).map(key => portraitEpOrigin(body, id, key, screenRegion));
}

/** Touch-based Pleasure gain can keep B hearts at the exact B1/B2 point that was touched. */
export function portraitEpOriginKeys(parts: readonly EpDamagePart[], touchBOrigin?: 'B1' | 'B2'): PortraitEpPointKey[] {
  return parts.flatMap(part => part === 'B' ? (touchBOrigin ? [touchBOrigin] : ['B1', 'B2']) : [part]);
}

/** Bは1部位分の総数を2点へ分け、奇数の余りはB1へ配る。 */
export function epHeartCountsByOrigin(parts: EpDamagePart[], countPerPart: number, limit = Number.POSITIVE_INFINITY, bEmitted = 0): number[] {
  const count = Math.max(0, Math.min(Math.floor(countPerPart), Math.floor(limit)));
  return parts.flatMap(part => {
    if (part !== 'B') return [count];
    const b1 = Math.ceil((bEmitted + count) / 2) - Math.ceil(bEmitted / 2);
    return [b1, count - b1];
  });
}

export interface EpHeartFlight {
  silent?: boolean;
  origins: PortraitPoint[];
  countPerOrigin: number;
  countsPerOrigin?: number[];
  partCount?: number;
  destination: () => PortraitPoint;
}

// In a batched presentation each origin launches separately in the same update.
const pendingHearts = new WeakMap<Phaser.Scene, number>();
function soundHearts(scene: Phaser.Scene, count: number): void {
  if (!count) return;
  const pending = pendingHearts.get(scene) ?? 0;
  pendingHearts.set(scene, pending + count);
  if (pending) return;
  queueMicrotask(() => {
    const total = pendingHearts.get(scene)!;
    pendingHearts.delete(scene);
    playSe(total >= 4 ? 'loveMany' : 'love');
  });
}

/** ハートだけを駆動。元のゲージTweenは変更せず、RibbonHudの表示遅延で到着と揃える。 */
export function flyEpHearts(scene: Phaser.Scene, flight: EpHeartFlight): Promise<void> {
  const cfg = EP_HEART_EFFECT;
  const limit = (flight.partCount ?? flight.origins.length) > 1 ? cfg.multiPartMaxCount : cfg.singlePartMaxCount;
  const burstEnd = Math.max(0.01, Math.min(0.8, cfg.burstEnd));
  const particles = flight.origins.flatMap((start, originIndex) => {
    const requested = flight.countsPerOrigin?.[originIndex] ?? flight.countPerOrigin;
    const count = Math.max(0, Math.min(Math.floor(requested), Math.floor(limit)));
    return Array.from({ length: count }, (_, index) => {
      const burst = heartBurst(start, index, count, cfg.burstRadius, cfg.fanAngle);
      const texture = heartTexture(Math.floor(Math.random() * cfg.imageSources.length));
      const image = cfg.imageSources.length && scene.textures.exists(texture)
        ? ignorePortraitHoverOcclusion(scene.add.image(start.x, start.y, texture))
        : undefined;
      image?.setDisplaySize(cfg.size, cfg.size * image.height / image.width).setDepth(cfg.depth);
      return { start, burst, image,
        burstEnd: Math.max(0.01, Math.min(0.8, burstEnd + (Math.random() * 2 - 1) * cfg.burstEndVariation)),
        curve: cfg.curveHeight * (0.65 + Math.random() * 0.7), bend: Math.random() * 2 - 1 };
    });
  });
  if (!flight.silent) soundHearts(scene, particles.length);
  return new Promise(resolve => {
    const state = { progress: 0 };
    let settled = false;
    let tween: Phaser.Tweens.Tween | undefined;
    const finish = () => {
      if (settled) return;
      settled = true;
      tween?.remove();
      scene.events.off('shutdown', finish);
      particles.forEach(p => p.image?.destroy());
      resolve();
    };
    scene.events.once('shutdown', finish);
    tween = scene.tweens.add({ targets: state, progress: 1, duration: cfg.travelDuration, ease: 'Linear',
      onUpdate: () => {
        const end = flight.destination();
        for (const p of particles) {
          if (p.image) {
            const at = heartPosition(p.start, p.burst, end, state.progress, 1, p.burstEnd, p.curve, p.bend);
            p.image.setPosition(at.x, at.y);
          }
        }
      },
      onComplete: finish, onStop: finish,
    });
  });
}

/** Scale around the image centre and fade out, with matching touch intensity on both screens. */
export function applySigilFrame(image: Phaser.GameObjects.Image, baseWidth: number, intensity: number, progress: number): void {
  const cfg = PORTRAIT_SIGIL_EFFECT, touch = PORTRAIT_TOUCH.sigilIntensity;
  const extra = Math.max(0, Math.min(touch.maximum, intensity) - 1);
  const width = baseWidth * (1 + extra * touch.scaleStep) * (1 + (cfg.expansion - 1) * progress);
  const alpha = Math.min(1, cfg.alpha * (1 + extra * touch.alphaStep));
  image.setDisplaySize(width, width * image.height / image.width)
    .setAlpha(alpha * Math.min(1, progress / 0.15) * (1 - progress));
}

/** 現在表示中の画像を基準に毎フレーム追従。連続発動は同じオーバーレイを再始動する。 */
export class PortraitSigil {
  private image?: Phaser.GameObjects.Image;
  private tween?: Phaser.Tweens.Tween;
  constructor(private scene: Phaser.Scene, private body: Phaser.GameObjects.Sprite, private portraitId: () => string | undefined) {
    scene.events.once('shutdown', () => this.clear());
  }
  private clear(): void { this.tween?.remove(); this.tween = undefined; this.image?.destroy(); this.image = undefined; }
  play(intensity = 1): boolean {
    this.clear();
    const body = this.body, cfg = PORTRAIT_SIGIL_EFFECT;
    const id = this.portraitId();
    if (!id || !characterPortraitAssets[id]?.sigilPoint || !body.parentContainer || !this.scene.textures.exists(SIGIL_TEXTURE)) return false;
    const image = this.image = ignorePortraitHoverOcclusion(this.scene.add.image(0, 0, SIGIL_TEXTURE));
    body.parentContainer.add(image);
    const state = { t: 0 };
    const update = () => {
      const current = this.portraitId(), point = current && characterPortraitAssets[current]?.sigilPoint;
      image.setVisible(Boolean(point) && body.visible);
      if (!point) return;
      const local = portraitLocalPoint(point, body), at = body.getLocalTransformMatrix().transformPoint(local.x, local.y);
      image.setPosition(at.x, at.y).setRotation(body.rotation);
      applySigilFrame(image, Math.abs(body.displayWidth) * cfg.widthRatio, intensity, state.t);
    };
    update();
    this.tween = this.scene.tweens.add({ targets: state, t: 1, duration: cfg.duration, onUpdate: update, onComplete: () => this.clear() });
    return image.visible;
  }
}
