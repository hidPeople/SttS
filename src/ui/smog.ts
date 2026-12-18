import type Phaser from 'phaser';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H } from './layout';
import { SMOG_LAYERS, type ConversationSmogSettings } from '../data/conversationTransitions';
import { smogFade, smogLayout, smogScale } from '../models/conversationTransition';

const textures = import.meta.glob<string>('../../assets/image/overlay/title_smog*.png', { eager: true, query: '?url', import: 'default' });

export function preloadSmog(scene: Phaser.Scene): void {
  for (const { key, file } of SMOG_LAYERS) {
    const url = textures['../../assets/image/' + file];
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

/** A conversation inserts the layers just below the text window. */
export function createSmog(scene: Phaser.Scene, conversation?: Phaser.GameObjects.Container, fadeIn = !!conversation, settings?: ConversationSmogSettings) {
  const layout = smogLayout(conversation ? settings : { anchorX: W/2, anchorY: H/2, mirrorX: false }, W);
  const fades = layout.map(({ key, x, y, seconds, startScale, minScale, scale, delay, fadeMs, shrinkMs, expandMs }) => {
    const image = scene.add.image(x, y, key).setScale(scale);
    const spin = scene.tweens.add({ targets: image, rotation: Math.PI * 2, duration: seconds * 1000, ease: 'Linear', repeat: -1 });
    if (!fadeIn) return;

    image.setAlpha(0);
    conversation?.addAt(image, conversation.length - 1);
    let fade = scene.tweens.add({ targets: image, alpha: 1, delay, duration: fadeMs, ease: smogFade });
    image.setOrigin(0.5, 0.5).setScale(scale * startScale);
    const motion = scene.tweens.chain({ targets: image, tweens: [
      { scale: scale * minScale, delay, duration: shrinkMs, ease: smogScale },
      { scale, duration: expandMs, ease: smogScale },
    ] });
    if (!conversation) return;
    image.once('destroy', () => { spin.stop(); fade.stop(); motion.stop(); });
    return ({ exitDelay, exitFadeMs }: typeof layout[number]) => {
      fade.stop();
      motion.stop();
      if (!image.alpha) { image.destroy(); return; }
      fade = scene.tweens.add({
        targets: image, alpha: 0, delay: exitDelay, duration: exitFadeMs, ease: 'Linear',
        onComplete: () => image.destroy(),
      });
    };
  });
  return (exit?: ConversationSmogSettings) => {
    const timing = smogLayout(exit);
    fades.forEach((hide, i) => hide?.(timing[i]));
  };
}
