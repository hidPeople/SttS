import type Phaser from 'phaser';
import type { StatusEffect } from '../models/types';

type IconSlot = { status: StatusEffect; slot: Phaser.GameObjects.Container };

/** Keep the previous grid cells occupied until the last overlapping exit finishes. */
export class StatusIconLayout {
  private cells: StatusEffect[] = [];
  private items: IconSlot[] = [];
  private exits = 0;

  constructor(private columns: number, private stepX: number, private stepY: number,
    private sameFamily: (previous: StatusEffect, next: StatusEffect) => boolean) {}

  dismiss(scene: Phaser.Scene, group: Phaser.GameObjects.Container) {
    if (!group.visible) {
      group.parentContainer.destroy();
      return;
    }
    this.exits++;
    dismissStatusIcon(scene, group, () => {
      if (--this.exits === 0) this.update(this.items);
    });
  }

  update(items: IconSlot[]) {
    this.items = items;
    if (!this.exits) {
      this.cells = items.map(item => item.status);
    } else {
      const live = new Set(items.map(item => item.status));
      for (const { status } of items) {
        if (this.cells.includes(status)) continue;
        const old = this.cells.findIndex(previous => !live.has(previous) && this.sameFamily(previous, status));
        if (old >= 0) this.cells[old] = status;
        else this.cells.push(status);
      }
    }
    items.forEach(({ status, slot }, order) => {
      const index = this.exits ? this.cells.indexOf(status) : order;
      slot.setPosition(index % this.columns * this.stepX, Math.floor(index / this.columns) * this.stepY);
    });
  }
}

/** The slot animates independently of trigger pulses on the icon itself. */
export function attachStatusIcon(scene: Phaser.Scene, owner: Phaser.GameObjects.Container, icon: Phaser.GameObjects.Container) {
  const slot = scene.add.container(0, 0, [icon]).setAlpha(0).setScale(0.68);
  owner.add(slot);
  const enter = () => {
    const tween = scene.tweens.add({
      targets: slot, alpha: 1, scale: 1, duration: 190, ease: 'Sine.easeOut',
    });
    slot.once('destroy', tween.stop, tween);
  };
  if (icon.visible) enter();
  else icon.once('iconready', enter);
}

function dismissStatusIcon(scene: Phaser.Scene, group: Phaser.GameObjects.Container, onComplete: () => void) {
  const slot = group.parentContainer;
  group.getAt<Phaser.GameObjects.Rectangle>(0).disableInteractive();
  scene.tweens.killTweensOf(slot);
  slot.parentContainer.bringToTop(slot);
  const exit = scene.tweens.chain({
    targets: slot,
    tweens: [
      { scaleX: 0.08, scaleY: 1.16, duration: 95, ease: 'Quad.easeIn' },
      { y: slot.y - 7, alpha: 0, duration: 85, ease: 'Quad.easeOut' },
    ],
    onComplete: () => { slot.destroy(); onComplete(); },
  });
  slot.once('destroy', exit.stop, exit);
}
