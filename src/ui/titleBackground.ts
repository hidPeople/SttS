import { logical } from '../models/renderResolution';
import type Phaser from 'phaser';
import { PORTRAIT_SIGIL_EFFECT } from '../data/epPresentation';
import { PLAYER_PORTRAIT_RENDERING } from '../data/ui';
import { TitleVoice } from '../platform/titleVoice';
import { isSePlaying, playSe } from '../platform/soundEffects';
import { transitionConversationBackground } from './conversationBackgroundTransition';
import { applySigilFrame } from './epHeartEffect';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H } from './layout';
import { revealInitialBackground } from './navigation';
import { onPrimaryClick, pointerActionHandled } from './pointerActions';
import { attachPointerLayer, preloadPointerLayer } from './pointerWarp';
import { createSmog, preloadSmog } from './smog';

const warpImages = {
  'title-shake-r': new URL('../../assets/image/background/title/title_B_ShakeR.png', import.meta.url).href,
  'title-shake-l': new URL('../../assets/image/background/title/title_B_ShakeL.png', import.meta.url).href,
  'title-touch-shake-r': new URL('../../assets/image/background/title/titleTouch_B_ShakeR.png', import.meta.url).href,
  'title-touch-shake-l': new URL('../../assets/image/background/title/titleTouch_B_ShakeL.png', import.meta.url).href,
  'title-turned-on-shake-r': new URL('../../assets/image/background/title/titleTurnedOn_B_ShakeR.png', import.meta.url).href,
  'title-turned-on-shake-l': new URL('../../assets/image/background/title/titleTurnedOn_B_ShakeL.png', import.meta.url).href,
};

const images = {
  'title-background': new URL('../../assets/image/background/title/title.png', import.meta.url).href,
  'title-b-mask': new URL('../../assets/image/background/title/title_B.png', import.meta.url).href,
  'title-touch': new URL('../../assets/image/background/title/titleTouch.png', import.meta.url).href,
  'title-turned-on': new URL('../../assets/image/background/title/titleTurnedOn.png', import.meta.url).href,
  'title-sigil': new URL('../../assets/image/ui/SigilTitle.png', import.meta.url).href,
};

export function preloadTitleBackground(scene: Phaser.Scene): void {
  preloadSmog(scene);
  for (const [key, url] of Object.entries(warpImages)) preloadPointerLayer(scene, key, url);
  for (const [key, url] of Object.entries(images)) {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

function followTitleBackground(scene: Phaser.Scene, root: Phaser.GameObjects.Container,
  zone: Phaser.GameObjects.Zone, limitX: number, limitY: number, canFollow: () => boolean): void {
  if (!limitX && !limitY) return;
  const { x, y } = zone;
  const input = scene.input;
  const pollRate = input.pollRate;
  const maxSpeed = 300; // px/s
  const deceleration = 500; // px/s², from full speed to rest over 90 px
  // The last addressable pixel is one short of the canvas size.
  const offset = (p: number, size: number) => Math.max(-1, Math.min(1, (size - 2 * p) / (size - 2)));
  let moving = false;
  let tx = 0, ty = 0;
  const update = (_time: number, delta: number) => {
    if (!canFollow()) {
      tx = ty = 0;
    } else if (input.isOver) {
      const mouse = input.mousePointer;
      if (mouse?.event && logical(mouse.x) >= 0 && logical(mouse.x) <= W && logical(mouse.y) >= 0 && logical(mouse.y) <= H) {
        tx = limitX * offset(logical(mouse.x), W);
        ty = limitY * offset(logical(mouse.y), H);
      }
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

export function createTitleBackground(scene: Phaser.Scene, canTouch: () => boolean, bootStart?: number): void {
  const root = scene.add.container(0, 0);
  // Keep the original 1920 x 1080 composition centred at its authored scale.
  const scale = W / 1920;
  const background = (key: string) => scene.add.image(W / 2, H / 2, key).setScale(scale);
  const normal = background('title-background');
  root.add(normal);
  const touch = background('title-touch').setAlpha(0);
  root.add(touch);
  const next = background('title-turned-on').setVisible(false);
  root.addAt(next, 0);
  // All three variants share the same source coordinates and motion on each side.
  const variants = (side: 'r' | 'l') => [
    { base: normal, key: `title-shake-${side}` },
    { base: touch, key: `title-touch-shake-${side}` },
    { base: next, key: `title-turned-on-shake-${side}` },
  ];
  const shakeR = attachPointerLayer(scene, variants('r'), { x: 1160, y: 520, width: 288, height: 244 }, canTouch);
  const shakeL = attachPointerLayer(scene, variants('l'), { x: 1432, y: 538, width: 376, height: 294 }, canTouch);
  const limitX = Math.max(0, (normal.width * scale - W) / 2);
  const limitY = Math.max(0, (normal.height * scale - H) / 2);
  const x = 1029 * scale, y = 938 * scale;
  // Only the artwork is masked at boot. The smoke fades in over the black cover.
  if (bootStart !== undefined) revealInitialBackground(scene, { x, y }, bootStart);
  createSmog(scene, undefined, bootStart !== undefined);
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
  // The sigil voice keeps the audio channel, including while its SE overlaps.
  const bodyTouchMode = () => {
    if (voice.isSigilPlaying) return 'shake';
    if (voice.canTouchB && !isSePlaying()) return 'voice';
  };
  let pressed: { pointer: Phaser.Input.Pointer; downTime: number; voiced: boolean } | undefined;
  bodyZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    const mode = pointer.button === 0 && canTouch() && bodyTouchMode();
    pressed = mode ? { pointer, downTime: pointer.downTime, voiced: mode === 'voice' } : undefined;
  });
  onPrimaryClick(bodyZone, pointer => {
    const start = pressed;
    pressed = undefined;
    if (start?.pointer !== pointer || start.downTime !== pointer.downTime || !canTouch() || pointerActionHandled(pointer)) return;
    const mode = bodyTouchMode();
    if (!mode) return;
    if (!shakeR?.(pointer)) shakeL?.(pointer);
    if (start.voiced && mode === 'voice') voice.touchB();
  });
  const zone = scene.add.zone(x, y, width, sigil.height * scale).setInteractive({ useHandCursor: true });
  followTitleBackground(scene, root, zone, limitX, limitY, canTouch);
  const showTouch = (playing: boolean, onComplete?: () => void) => {
    if (!touch.active) return;
    scene.tweens.killTweensOf(touch);
    const alpha = playing ? 1 : 0;
    // Opaque artwork only needs the foreground half of the portrait transition.
    const duration = PLAYER_PORTRAIT_RENDERING.transitionDuration * 0.5 * Math.abs(alpha - touch.alpha);
    if (duration <= 0 || !scene.sys.isActive()) {
      touch.setAlpha(alpha);
      onComplete?.();
    } else scene.tweens.add({ targets: touch, alpha, duration, ease: 'Linear', onComplete });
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
      // Keep the pulse centre fixed even if parallax moves during the touch fade.
      const originX = zone.x / W, originY = zone.y / H;
      showTouch(true, () => {
        normal.destroy();
        next.setVisible(true);
        reveal = transitionConversationBackground(scene, root, touch, next,
          { type: 'radial', originX, originY, duration: 1000, feather: 0.16 },
          () => {
            reveal = undefined;
            root.sendToBack(next);
          });
        // Cover the outgoing patches with the same radial mask as the outgoing artwork.
        // The new patches remain behind the opaque touch image until reveal completes.
        root.bringToTop(next);
      });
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
