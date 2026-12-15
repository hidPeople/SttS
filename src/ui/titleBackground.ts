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
  'title-smog1': new URL('../../assets/image/overlay/title_smog1.png', import.meta.url).href,
  'title-smog2': new URL('../../assets/image/overlay/title_smog2.png', import.meta.url).href,
  'title-smog3': new URL('../../assets/image/overlay/title_smog3.png', import.meta.url).href,
  'title-sigil': new URL('../../assets/image/ui/SigilTitle.png', import.meta.url).href,
};

export function preloadTitleBackground(scene: Phaser.Scene): void {
  for (const [key, url] of Object.entries(images)) {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

function createTitleSmog(scene: Phaser.Scene, scale: number): void {
  // Back to front, in source pixels relative to the unshifted background centre.
  for (const { key, x, y, seconds } of [
    { key: 'title-smog3', x: 52, y: -152, seconds: 150 },
    { key: 'title-smog2', x: 39, y: -117, seconds: 90 },
    { key: 'title-smog1', x: 8, y: -92, seconds: 60 },
  ]) {
    const image = scene.add.image(W / 2 + x * scale, H / 2 + y * scale, key).setScale(scale);
    scene.tweens.add({ targets: image, rotation: Math.PI * 2, duration: seconds * 1000, ease: 'Linear', repeat: -1 });
  }
}

function followTitleBackground(scene: Phaser.Scene, root: Phaser.GameObjects.Container,
  zone: Phaser.GameObjects.Zone, limitX: number, limitY: number, canStart: () => boolean): void {
  if (!limitX && !limitY) return;
  const { x, y } = zone;
  const input = scene.input;
  const pollRate = input.pollRate;
  const maxSpeed = 300; // px/s
  const deceleration = 500; // px/s², from full speed to rest over 90 px
  // The last addressable pixel is one short of the canvas size.
  const offset = (p: number, size: number) => Math.max(-1, Math.min(1, (size - 2 * p) / (size - 2)));
  let started = false, moving = false;
  let tx = 0, ty = 0;
  const update = (_time: number, delta: number) => {
    const mouse = input.mousePointer;
    if (input.isOver && mouse?.event && mouse.x >= 0 && mouse.x <= W && mouse.y >= 0 && mouse.y <= H) {
      tx = limitX * offset(mouse.x, W);
      ty = limitY * offset(mouse.y, H);
    }
    // Wait for the initial menu reveal only. Later dialogs still allow movement.
    if (!started) {
      if (!canStart()) return;
      started = true;
    }
    const dx = tx - root.x, dy = ty - root.y;
    if (!dx && !dy) {
      if (moving) input.setPollRate(pollRate);
      moving = false;
      return;
    }

    // Keep hover accurate while the artwork is catching up to a stationary mouse.
    if (!moving) input.setPollAlways();
    moving = true;
    const seconds = Math.min(delta / 1000, 1 / 30);
    const distance = Math.hypot(dx, dy);
    // Use the stopping distance so speed falls linearly in time for a fixed target.
    const speed = Math.min(maxSpeed, Math.sqrt(2 * deceleration * distance));
    if (speed <= deceleration * seconds) root.setPosition(tx, ty);
    else {
      const averageSpeed = speed === maxSpeed ? speed : speed - deceleration * seconds / 2;
      const fraction = averageSpeed * seconds / distance;
      root.setPosition(root.x + dx * fraction, root.y + dy * fraction);
    }
    zone.setPosition(x + root.x, y + root.y);
  };
  scene.events.on('update', update);
  scene.events.once('shutdown', () => {
    scene.events.off('update', update);
    if (moving) input.setPollRate(pollRate);
  });
}

export function createTitleBackground(scene: Phaser.Scene, canTouch: () => boolean): void {
  const root = scene.add.container(0, 0);
  // Keep the original 1920 x 1080 composition centred at its authored scale.
  const scale = W / 1920;
  const background = (key: string) => scene.add.image(W / 2, H / 2, key).setScale(scale);
  const normal = background('title-background');
  root.add(normal);
  const touch = background('title-touch').setAlpha(0);
  root.add(touch);
  createTitleSmog(scene, scale);
  const limitX = Math.max(0, (normal.width * scale - W) / 2);
  const limitY = Math.max(0, (normal.height * scale - H) / 2);
  const x = 1029 * scale, y = 938 * scale;
  // Leave the pulse in screen space, independent of subsequent background movement.
  const sigil = scene.add.image(x, y, 'title-sigil').setAlpha(0);
  const width = sigil.width * scale;
  const voice = new TitleVoice();
  // The invisible mask defines both the cursor and clicks. Reuse the last pixel while stationary.
  let lastX = -1, lastY = -1, lastHit = false;
  const bodyZone = scene.add.zone(W / 2, H / 2, W, H).setInteractive({
    useHandCursor: true,
    hitArea: {},
    hitAreaCallback: (_area: unknown, px: number, py: number) => {
      if (!canTouch() || px < 0 || py < 0 || px >= W || py >= H) return false;
      const sx = Math.floor((px + limitX - root.x) / scale);
      const sy = Math.floor((py + limitY - root.y) / scale);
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
  const zone = scene.add.zone(x, y, width, sigil.height * scale).setInteractive({ useHandCursor: true });
  followTitleBackground(scene, root, zone, limitX, limitY, canTouch);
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
    if (!canTouch()) return;
    count++;
    const intensity = count > 3 ? 2 : count;
    playSe('sigil');
    voice.play(count, count < 3 ? showTouch : undefined);
    pulse?.remove();
    sigil.setPosition(zone.x, zone.y).setAlpha(0);
    pulse = scene.tweens.addCounter({
      from: 0, to: 1, duration: PORTRAIT_SIGIL_EFFECT.duration,
      onUpdate: tween => applySigilFrame(sigil, width, intensity, tween.getValue() ?? 0),
      onComplete: () => { pulse = undefined; sigil.setAlpha(0); },
    });
    if (count === 3) {
      const next = background('title-turned-on');
      root.addAt(next, 0);
      reveal = transitionConversationBackground(scene, root, normal, next,
        { type: 'radial', originX: zone.x / W, originY: zone.y / H, duration: 1000, feather: 0.16 },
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
