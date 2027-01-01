import { flightPose } from '../models/presentationMath.mjs';
import { playSe } from '../platform/soundEffects';
import Phaser from 'phaser';

export const HAND_REST_Y = 660;

export function handPose(x: number, centerX: number) {
  const offset = Phaser.Math.Clamp((x - centerX) / 345, -1, 1);
  return { y: HAND_REST_Y + offset * offset * 12, angle: offset * 5 };
}

/** Quadratic flight, with the container as tween target so existing cancellation works. */
export function flyCard(scene: Phaser.Scene, card: Phaser.GameObjects.Container,
  destination: { x: number; y: number; scale: number; angle: number; alpha?: number },
  options: { duration: number; delay?: number; arc?: number; onStart?: () => void; onComplete: () => void }) {
  scene.tweens.killTweensOf(card);
  const start = { x: card.x, y: card.y, scale: card.scaleX, angle: card.angle, alpha: card.alpha };
  // Tween a numeric property on the container; x/y remain controlled by the curve.
  const moving = card as Phaser.GameObjects.Container & { flightProgress: number };
  moving.flightProgress = 0;
  scene.tweens.add({
    targets: moving, flightProgress: 1, duration: options.duration, delay: options.delay ?? 0, ease: 'Cubic.easeInOut',
    onStart: options.onStart,
    onUpdate: () => {
      const t = moving.flightProgress;
      const pose = flightPose(start, destination, options.arc ?? 60, t);
      card.setPosition(pose.x, pose.y).setScale(pose.scale).setAngle(pose.angle);
      card.setAlpha(Phaser.Math.Linear(start.alpha, destination.alpha ?? 1, t));
    }, onComplete: options.onComplete,
  });
}

export function cardBurst(scene: Phaser.Scene, x: number, y: number, color: number, depth = 2100, speed = 1): void {
  const ring = scene.add.circle(x, y, 30).setStrokeStyle(2, color, 0.8).setDepth(depth);
  scene.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 360 * speed, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI * 2 / 10;
    const spark = scene.add.rectangle(x + Math.cos(angle) * 20, y + Math.sin(angle) * 20, 3, 7, color).setAngle(i * 36).setDepth(depth);
    scene.tweens.add({ targets: spark, x: x + Math.cos(angle) * 80, y: y + Math.sin(angle) * 60 - 20, alpha: 0, scale: 0.2, angle: i * 36 + 80, duration: (420 + i * 12) * speed, ease: 'Cubic.easeOut', onComplete: () => spark.destroy() });
  }
}

export function vanishCard(scene: Phaser.Scene, view: Phaser.GameObjects.Container, done: () => void, sound = true, scale = 1, duration = 420): void {
  if (sound) playSe('vanish');
  scene.tweens.killTweensOf(view);
  view.setDepth(2100);
  cardBurst(scene, view.x, view.y - 20, 0xe5beed, 2100, duration / 420);
  scene.tweens.add({
    targets: view, y: view.y - 44, alpha: 0, scaleX: scale * .65, scaleY: scale * 1.12,
    duration, ease: 'Cubic.easeIn', onComplete: done,
  });
}

/** Present the confirmed copies together, including selections scrolled out of view. */
export function showRemovedCards(scene: Phaser.Scene, views: Phaser.GameObjects.Container[], done: () => void,
  {removeHoldMs,removeVanishMs} = {removeHoldMs:560,removeVanishMs:420}): void {
  if (!views.length || !removeHoldMs && !removeVanishMs) {
    views.forEach(view => view.destroy());
    done();
    return;
  }
  const columns = Math.min(views.length, 8);
  const rows = Math.ceil(views.length / columns);
  const scale = Math.min(1.28, 1140 / (columns * 182), 580 / (rows * 254));
  let remaining = views.length;
  views.forEach((view, index) => {
    const row = Math.floor(index / columns);
    const count = Math.min(columns, views.length - row * columns);
    const x = 640 + (index % columns - (count - 1) / 2) * 182 * scale;
    const y = 360 + (row - (rows - 1) / 2) * 254 * scale;
    if (removeHoldMs > 0) {
      view.setPosition(x, y + 18).setAlpha(0).setScale(scale * .88).setDepth(2100);
      scene.tweens.add({ targets: view, y, scale, alpha: 1, duration: Math.min(180,removeHoldMs), ease: 'Cubic.easeOut' });
    } else view.setPosition(x, y).setAlpha(1).setScale(scale).setDepth(2100);
    const stagger = index * Math.min(100, 240 / Math.max(1, views.length - 1));
    scene.time.delayedCall(removeHoldMs + (removeVanishMs ? stagger : 0), () => {
      const finish = () => {
        view.destroy();
        if (--remaining === 0) scene.time.delayedCall(120 * removeVanishMs / 420, done);
      };
      if (removeVanishMs) vanishCard(scene, view, finish, index === 0, scale, removeVanishMs);
      else finish();
    });
  });
}
