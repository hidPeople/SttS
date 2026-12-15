import type Phaser from 'phaser';
import { PORTRAIT_SIGIL_EFFECT } from '../data/epPresentation';
import { PLAYER_PORTRAIT_RENDERING } from '../data/ui';
import { TitleVoice } from '../platform/titleVoice';
import { isSePlaying, playSe } from '../platform/soundEffects';
import { transitionConversationBackground } from './conversationBackgroundTransition';
import { applySigilFrame } from './epHeartEffect';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H } from './layout';
import { onPrimaryClick, pointerActionHandled } from './pointerActions';

const images = {
  'title-background': new URL('../../assets/image/background/title.png', import.meta.url).href,
  'title-b-mask': new URL('../../assets/image/background/title_B.png', import.meta.url).href,
  'title-touch': new URL('../../assets/image/background/titleTouch.png', import.meta.url).href,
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
  const touch = background('title-touch').setAlpha(0);
  root.add(touch);
  // The artwork, pulse, touch region and reveal share one point in source pixels.
  const originX = 1029 / normal.width, originY = 938 / normal.height;
  const x = W * originX, y = H * originY;
  const sigil = scene.add.image(x, y, 'title-sigil').setAlpha(0);
  root.add(sigil);
  const width = sigil.width * W / normal.width;
  const voice = new TitleVoice();
  // The invisible mask defines both the cursor and clicks. Reuse the last pixel while stationary.
  const scaleX = normal.width / W, scaleY = normal.height / H;
  let lastX = -1, lastY = -1, lastHit = false;
  const bodyZone = scene.add.zone(W / 2, H / 2, W, H).setInteractive({
    useHandCursor: true,
    hitArea: {},
    hitAreaCallback: (_area: unknown, px: number, py: number) => {
      if (!canTouch() || px < 0 || py < 0 || px >= W || py >= H) return false;
      const sx = Math.floor(px * scaleX), sy = Math.floor(py * scaleY);
      if (sx !== lastX || sy !== lastY) {
        lastX = sx;
        lastY = sy;
        lastHit = (scene.textures.getPixelAlpha(sx, sy, 'title-b-mask') ?? 0) > 0;
      }
      return lastHit;
    },
  });
  let pressed: Phaser.Input.Pointer | undefined;
  let downTime = 0;
  bodyZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    pressed = pointer.button === 0 && canTouch() && voice.canTouchB && !isSePlaying() ? pointer : undefined;
    downTime = pointer.downTime;
  });
  onPrimaryClick(bodyZone, pointer => {
    const startedHere = pressed === pointer && downTime === pointer.downTime;
    pressed = undefined;
    if (startedHere && canTouch() && !pointerActionHandled(pointer) && !isSePlaying()) voice.touchB();
  });
  const zone = scene.add.zone(x, y, width, sigil.height * H / normal.height).setInteractive({ useHandCursor: true });
  const showTouch = (playing: boolean) => {
    if (!touch.active) return;
    scene.tweens.killTweensOf(touch);
    const alpha = playing ? 1 : 0;
    // Opaque artwork only needs the foreground half of the portrait transition.
    const duration = PLAYER_PORTRAIT_RENDERING.transitionDuration * 0.5 * Math.abs(alpha - touch.alpha);
    if (duration <= 0 || !scene.sys.isActive()) touch.setAlpha(alpha);
    else scene.tweens.add({ targets: touch, alpha, duration, ease: 'Linear' });
  };
  let count = 0;
  let pulse: Phaser.Tweens.Tween | undefined;
  let reveal: ReturnType<typeof transitionConversationBackground> | undefined;
  onPrimaryClick(zone, () => {
    if (!canTouch() || count >= 3) return;
    count++;
    playSe('sigil');
    voice.play(count, count < 3 ? showTouch : undefined);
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
  const pause = () => { pressed = undefined; voice.pause(); };
  const resume = () => voice.resume();
  scene.events.on('pause', pause);
  scene.events.on('resume', resume);
  scene.events.once('shutdown', () => {
    scene.events.off('pause', pause);
    scene.events.off('resume', resume);
    reveal?.cancel();
    voice.dispose();
  });
}
