import type Phaser from 'phaser';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H } from './layout';

// Back to front. Offsets use the original title artwork's pixel coordinates.
// Entrance scale factors are relative to each layer's full size.
const layers = [
  { key: 'title-smog3', url: new URL('../../assets/image/overlay/title_smog3.png', import.meta.url).href, x: 52, y: -152, seconds: 150, startScale: 0.95, minScale: 0.90 },
  { key: 'title-smog2', url: new URL('../../assets/image/overlay/title_smog2.png', import.meta.url).href, x: 39, y: -117, seconds: 90, startScale: 0.98, minScale: 0.95 },
  { key: 'title-smog1', url: new URL('../../assets/image/overlay/title_smog1.png', import.meta.url).href, x: 8, y: -92, seconds: 60, startScale: 0.99, minScale: 0.98 },
];

export function preloadSmog(scene: Phaser.Scene): void {
  for (const { key, url } of layers) {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

/** A conversation inserts the layers just below the text window. */
export function createSmog(scene: Phaser.Scene, conversation?: Phaser.GameObjects.Container, fadeIn = !!conversation) {
  const scale = W / 1920;
  const fades = layers.map(({ key, x, y, seconds, startScale, minScale }, index) => {
    const frontIndex = layers.length - 1 - index;
    const dx = conversation ? -x * scale - frontIndex * 10 : x * scale;
    const image = scene.add.image(W / 2 + dx, H / 2 + y * scale, key).setScale(scale);
    const spin = scene.tweens.add({ targets: image, rotation: Math.PI * 2, duration: seconds * 1000, ease: 'Linear', repeat: -1 });
    if (!fadeIn) return;

    image.setAlpha(0);
    conversation?.addAt(image, conversation.length - 1);
    const delay = frontIndex * 200;
    let fade = scene.tweens.add({ targets: image, alpha: 1, delay, duration: 300, ease: 'Sine.easeOut' });
    image.setOrigin(0.5, 0.5).setScale(scale * startScale);
    const motion = scene.tweens.chain({ targets: image, tweens: [
      { scale: scale * minScale, delay, duration: 300, ease: 'Sine.easeInOut' },
      { scale, duration: 480, ease: 'Sine.easeInOut' },
    ] });
    if (!conversation) return;
    image.once('destroy', () => { spin.stop(); fade.stop(); motion.stop(); });
    return () => {
      fade.stop();
      motion.stop();
      if (!image.alpha) { image.destroy(); return; }
      fade = scene.tweens.add({
        targets: image, alpha: 0, delay: index * 100, duration: 100, ease: 'Linear',
        onComplete: () => image.destroy(),
      });
    };
  });
  return () => fades.forEach(hide => hide?.());
}
