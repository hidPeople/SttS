import type Phaser from 'phaser';

const TARGET_FADE_MS = 120;
const fades = new WeakMap<Phaser.GameObjects.Container, { goal: number; tween: Phaser.Tweens.Tween }>();

/** Fade independently of the position/scale tweens that hand reflow cancels. */
export function setTargetAlpha(
  layer: Phaser.GameObjects.Container,
  goal: number,
  animate: boolean,
  handCard?: { readonly ready: boolean },
): void {
  const previous = fades.get(layer);
  // HUD refreshes can repeat the same request immediately after selecting an enemy.
  if (previous?.goal === goal) return;
  if (previous) {
    previous.tween.stop();
    fades.delete(layer);
  }
  if (layer.alpha === goal) return;
  if (!animate) {
    layer.setAlpha(goal);
    return;
  }

  const phase = { alpha: layer.alpha };
  const tween = layer.scene.tweens.add({
    targets: phase, alpha: goal, duration: TARGET_FADE_MS, ease: 'Sine.easeOut',
    onUpdate: () => {
      // Discard, play and transformation take ownership of the card's opacity.
      if (!layer.active || (handCard && !handCard.ready)) {
        tween.stop();
        fades.delete(layer);
        return;
      }
      layer.setAlpha(phase.alpha);
    },
    onComplete: () => fades.delete(layer),
  });
  fades.set(layer, { goal, tween });
}
