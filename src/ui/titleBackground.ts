import type Phaser from 'phaser';
import { PORTRAIT_SIGIL_EFFECT } from '../data/epPresentation';
import { TitleVoice } from '../platform/titleVoice';
import { playSe } from '../platform/soundEffects';
import { transitionConversationBackground } from './conversationBackgroundTransition';
import { applySigilFrame } from './epHeartEffect';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H } from './layout';
import { onPrimaryClick } from './pointerActions';

const images = {
  'title-background': new URL('../../assets/image/background/title.png', import.meta.url).href,
  'title-turned-on': new URL('../../assets/image/background/titleTurnedOn.png', import.meta.url).href,
  'title-sigil': new URL('../../assets/image/ui/SigilTitle.png', import.meta.url).href,
};

export function preloadTitleBackground(scene: Phaser.Scene): void {
  for (const [key, url] of Object.entries(images)) {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

export function createTitleBackground(scene: Phaser.Scene, canTouch: () => boolean): void {
  const root = scene.add.container(0, 0);
  const background = (key: string) => scene.add.image(W / 2, H / 2, key).setDisplaySize(W, H);
  const normal = background('title-background');
  root.add(normal);
  // The artwork, pulse, touch region and reveal share one point in source pixels.
  const originX = 1029 / normal.width, originY = 938 / normal.height;
  const x = W * originX, y = H * originY;
  const sigil = scene.add.image(x, y, 'title-sigil').setAlpha(0);
  root.add(sigil);
  const width = sigil.width * W / normal.width;
  const zone = scene.add.zone(x, y, width, sigil.height * H / normal.height).setInteractive({ useHandCursor: true });
  const voice = new TitleVoice();
  let count = 0;
  let pulse: Phaser.Tweens.Tween | undefined;
  let reveal: ReturnType<typeof transitionConversationBackground> | undefined;
  onPrimaryClick(zone, () => {
    if (!canTouch() || count >= 3) return;
    count++;
    playSe('sigil');
    voice.play(count);
    pulse?.remove();
    sigil.setAlpha(0);
    pulse = scene.tweens.addCounter({
      from: 0, to: 1, duration: PORTRAIT_SIGIL_EFFECT.duration,
      onUpdate: tween => applySigilFrame(sigil, width, count, tween.getValue() ?? 0),
      onComplete: () => { pulse = undefined; sigil.setAlpha(0); },
    });
    if (count === 3) {
      zone.disableInteractive();
      const next = background('title-turned-on');
      root.addAt(next, 0);
      reveal = transitionConversationBackground(scene, root, normal, next,
        { type: 'radial', originX, originY, duration: 1000, feather: 0.16 },
        () => { reveal = undefined; });
    }
  });
  const stop = () => voice.stop();
  scene.events.on('pause', stop);
  scene.events.once('shutdown', () => {
    scene.events.off('pause', stop);
    reveal?.cancel();
    voice.dispose();
  });
}
