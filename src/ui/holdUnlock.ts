import type Phaser from 'phaser';

/** The release that completes the hold must not also activate the newly enabled button. */
export function bindHoldUnlock(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject, durationMs: number,
  available: () => boolean, begin: () => (fraction: number) => void, unlock: () => void, enable: () => void): void {
  let press: Phaser.Input.Pointer | undefined;
  let started = 0;
  let paint: ((fraction: number) => void) | undefined;
  let unlocked = false;
  const detach = () => {
    scene.events.off('postupdate', update);
    scene.input.off('gameout', cancel);
    scene.input.off('pointerup', release);
    window.removeEventListener('blur', cancel);
    press = undefined;
    paint = undefined;
  };
  const finish = () => {
    detach();
    if (!unlocked) return;
    target.off('pointerdown', down);
    target.off('pointerout', cancel);
    target.off('destroy', detach);
    enable();
  };
  const cancel = () => {
    if (!press || unlocked) return;
    paint?.(0);
    detach();
  };
  const advance = () => {
    if (unlocked) return;
    const fraction = Math.min(1, (performance.now() - started) / durationMs);
    if (fraction > 0) paint?.(fraction);
    if (fraction === 1) {
      unlocked = true;
      unlock();
    }
  };
  const release = (pointer: Phaser.Input.Pointer) => {
    if (press !== pointer || pointer.button !== 0) return;
    if (available() && performance.now() - started >= durationMs) advance();
    if (unlocked) finish();
    else cancel();
  };
  const update = () => {
    if (!press) return;
    if (!press.leftButtonDown()) {
      if (unlocked) finish();
      else cancel();
    } else if (!available()) cancel();
    else advance();
  };
  const down = (pointer: Phaser.Input.Pointer) => {
    if (pointer.button !== 0 || press || !available()) return;
    press = pointer;
    started = performance.now();
    paint = begin();
    scene.events.on('postupdate', update);
    scene.input.on('pointerup', release);
    scene.input.on('gameout', cancel);
    window.addEventListener('blur', cancel);
  };
  target.on('pointerdown', down);
  target.on('pointerout', cancel);
  target.once('destroy', detach);
}
