import type Phaser from 'phaser';
import { cardTextResolution } from '../models/cardTextResolution';

/** Covers hand, rewards and nested pile previews through their shared card root. */
export function bindCardTextResolution(scene: Phaser.Scene, root: Phaser.GameObjects.Container, description?: Phaser.GameObjects.Container): void {
  const matrix = root.getWorldTransformMatrix();
  const parentMatrix = root.getLocalTransformMatrix();
  const apply = (object: Phaser.GameObjects.GameObject, resolution: number) => {
    if (object.type === 'Text') {
      const text = object as Phaser.GameObjects.Text;
      if (text.style.resolution !== resolution) text.setResolution(resolution);
    } else if (object.type === 'Container') {
      for (const child of (object as Phaser.GameObjects.Container).list) apply(child, resolution);
    }
  };
  let lastResolution = 0;
  let lastBody: Phaser.GameObjects.GameObject | undefined;
  const sync = () => {
    let scale = Math.abs(root.scaleX);
    let uniform = true;
    for (let object: Phaser.GameObjects.Container | null = root; object; object = object.parentContainer) {
      if (!object.active || !object.visible) return;
      if (object !== root) {
        if (Math.abs(object.scaleX) !== Math.abs(object.scaleY)) uniform = false;
        scale *= Math.abs(object.scaleX);
      }
    }
    // Only non-uniform ancestors can turn rotation into a change in effective width.
    if (!uniform) {
      root.getWorldTransformMatrix(matrix, parentMatrix);
      scale = Math.hypot(matrix.a, matrix.b);
    }
    const resolution = cardTextResolution(scale);
    // renderCardText replaces all lines together. The first line identifies a
    // rebuild even if the text changed twice before the next postupdate.
    const body = description?.list[0];
    if (description && resolution === lastResolution && lastBody === body) return;
    lastResolution = resolution;
    lastBody = body;
    apply(root, resolution);
  };
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    scene.events.off('postupdate', sync);
    scene.events.off('shutdown', dispose);
    root.off('destroy', dispose);
    matrix.destroy(); parentMatrix.destroy();
  };
  scene.events.on('postupdate', sync);
  scene.events.once('shutdown', dispose);
  root.once('destroy', dispose);
  sync();
}
