import type Phaser from 'phaser';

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

export function dismissStatusIcon(scene: Phaser.Scene, group: Phaser.GameObjects.Container) {
  const slot = group.parentContainer;
  group.getAt<Phaser.GameObjects.Rectangle>(0).disableInteractive();
  if (!group.visible) {
    slot.destroy();
    return;
  }
  scene.tweens.killTweensOf(slot);
  slot.parentContainer.bringToTop(slot);
  const exit = scene.tweens.chain({
    targets: slot,
    tweens: [
      { scaleX: 0.08, scaleY: 1.16, duration: 95, ease: 'Quad.easeIn' },
      { y: slot.y - 7, alpha: 0, duration: 85, ease: 'Quad.easeOut' },
    ],
    onComplete: () => slot.destroy(),
  });
  slot.once('destroy', exit.stop, exit);
}
