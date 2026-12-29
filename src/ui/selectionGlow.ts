import type Phaser from 'phaser';
import { SELECTION_GLOW } from '../data/ui';
import { CARD_FRAME } from '../data/cardAppearance';

function drawHalo(halo: Phaser.GameObjects.Graphics, width: number, height: number, color: number, spread: number, radius: number) {
  for (let offset = spread; offset >= 1; offset -= 1) {
    const alpha = 0.5 * Math.pow(1 - (offset - 1) / spread, 2);
    halo.lineStyle(2, color, alpha).strokeRoundedRect(
      -width / 2 - offset, -height / 2 - offset,
      width + offset * 2, height + offset * 2, offset + radius,
    );
  }
}

/** One non-interactive outline per highlighted element, disposed with the tutorial page. */
export function addTutorialHalo(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, bounds: Phaser.Geom.Rectangle): void {
  const halo = scene.add.graphics().setPosition(bounds.centerX, bounds.centerY);
  layer.add(halo);
  const small = Math.min(bounds.width, bounds.height) <= 40;
  const radius = small ? 5 : 10;
  drawHalo(halo, bounds.width, bounds.height, 0xffffff, small ? 7 : 12, radius);
  halo.lineStyle(1.5, 0xffffff, 0.95).strokeRoundedRect(
    -bounds.width / 2 - 1, -bounds.height / 2 - 1, bounds.width + 2, bounds.height + 2, radius + 1);
  const pulse = scene.tweens.add({
    targets: halo, alpha: 0.48, duration: SELECTION_GLOW.card.pulseDuration / 2,
    ease: 'Sine.easeInOut', yoyo: true, repeat: -1,
  });
  halo.once('destroy', () => pulse.remove());
}

/** Separate from gameplay tweens so rejecting a queued card cannot interrupt an energy gain. */
export function flashRejectedSource(scene: Phaser.Scene, target: Phaser.GameObjects.Image | Phaser.GameObjects.Container, iconSize?: number): void {
  const previous = target.getData('rejectionHalo') as Phaser.GameObjects.Graphics | undefined;
  previous?.destroy();
  const halo = scene.add.graphics();
  const config = SELECTION_GLOW.card;
  if ('addAt' in target) {
    // Slot 0 is the input rectangle used by status dismissal and tutorial positioning.
    target.addAt(halo, 1);
    drawHalo(halo, iconSize!, iconSize!, config.unusableColor, Math.min(9, config.spread), 5);
  } else {
    halo.setPosition(target.x, target.y).setDepth(target.depth - 1);
    drawHalo(halo, target.displayWidth, target.displayHeight, config.unusableColor, config.spread, 12);
  }
  target.setData('rejectionHalo', halo);
  halo.setAlpha(0);
  const pulse = scene.tweens.add({
    targets: halo, alpha: 1, duration: 120, ease: 'Sine.easeInOut', yoyo: true, repeat: 1,
    onComplete: () => halo.destroy(),
  });
  halo.once('destroy', () => {
    pulse.remove();
    if (target.active) target.setData('rejectionHalo', undefined);
  });
}

/** A soft halo behind the card. Parent transforms/opacity apply to the halo too. */
export class CardSelectionGlow {
  private halo: Phaser.GameObjects.Graphics;
  private pulse?: Phaser.Tweens.Tween;
  private color?: number;

  constructor(private scene: Phaser.Scene, parent: Phaser.GameObjects.Container, private width: number, private height: number) {
    this.halo = scene.add.graphics().setVisible(false);
    parent.addAt(this.halo, 0);
    this.halo.once('destroy', () => this.stop());
  }

  set(selected: boolean, usable = true, dimmed = false): void {
    if (!selected) {
      this.stop();
      this.halo.setVisible(false);
      return;
    }
    const config = SELECTION_GLOW.card;
    const color = usable ? config.usableColor : config.unusableColor;
    this.draw(color);
    const multiplier = dimmed ? config.dimmedMultiplier : 1;
    // Keep the current phase when usability changes during selection.
    this.halo.setData('glowMultiplier', multiplier);
    if (!this.pulse) {
      this.halo.setVisible(true);
      const phase = { alpha: config.maxAlpha };
      const update = () => this.halo.setAlpha(phase.alpha * this.halo.getData('glowMultiplier'));
      update();
      this.pulse = this.scene.tweens.add({
        targets: phase, alpha: config.minAlpha, duration: Math.max(1, config.pulseDuration / 2),
        ease: 'Sine.easeInOut', yoyo: true, repeat: -1, onUpdate: update,
      });
    }
  }

  /** Uses the same child halo, so neighboring cards still occlude it normally. */
  setSteady(color: number, alpha: number): void {
    this.stop();
    this.draw(color);
    this.halo.setVisible(true).setAlpha(alpha);
  }

  private draw(color: number): void {
    // Geometry is rebuilt only when color changes, never for each animation frame.
    if (color !== this.color) {
      this.color = color;
      this.halo.clear();
      drawHalo(this.halo, this.width, this.height, color, Math.max(1, SELECTION_GLOW.card.spread), CARD_FRAME.cornerRadius);
    }
  }

  private stop(): void {
    this.pulse?.remove();
    this.pulse = undefined;
  }
}

/** A transient alpha-contour glow; no hitbox, tint, layout or depth changes. */
export class EnemySelectionGlow {
  private clear?: () => void;

  constructor(private scene: Phaser.Scene) {
    scene.events.once('shutdown', () => this.stop());
  }

  stop(): void {
    this.clear?.();
    this.clear = undefined;
  }

  play(body: Phaser.GameObjects.Sprite | Phaser.GameObjects.Rectangle): void {
    this.stop();
    const config = SELECTION_GLOW.enemy;
    // PreFX runs the glow shader only around the sprite, not across the screen.
    // Its radius/quality are compiled once from SELECTION_GLOW in main.ts.
    const preFX = 'preFX' in body ? body.preFX : undefined;
    if (!body.active || !preFX || !('gl' in this.scene.sys.renderer) || config.strength <= 0) return;
    const padding = preFX.padding;
    preFX.setPadding(Math.max(padding, Math.ceil(config.spread) + 1));
    const fx = preFX.addGlow(config.color, 0, 0, false);
    let tween: Phaser.Tweens.Tween | undefined;
    const cleanup = () => {
      tween?.remove();
      tween = undefined;
      body.off('destroy', cleanup);
      if (preFX.gameObject) {
        preFX.remove(fx);
        preFX.setPadding(padding);
        // remove alone leaves PreFX enabled, still copying the sprite each frame.
        if (!preFX.list.length) preFX.disable();
      }
      if (this.clear === cleanup) this.clear = undefined;
    };
    this.clear = cleanup;
    body.once('destroy', cleanup);
    tween = this.scene.tweens.add({
      targets: fx, outerStrength: config.strength, duration: Math.max(1, config.riseDuration), ease: 'Sine.easeOut',
      onComplete: () => {
        tween = this.scene.tweens.add({
          targets: fx, outerStrength: 0, duration: Math.max(1, config.fadeDuration), ease: 'Sine.easeIn',
          onComplete: cleanup,
        });
      },
    });
  }
}
