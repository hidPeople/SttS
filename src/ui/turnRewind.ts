import type Phaser from 'phaser';
import minuteUrl from '../../assets/image/ui/Clock_minute.png';
import hourUrl from '../../assets/image/ui/Clock_hour.png';
import { TURN_REWIND_SE } from '../data/soundEffects';
import { beginRewindBgm } from '../platform/bgm';
import { beginExclusiveSe } from '../platform/soundEffects';
import { createTransitionLayer, holdNavigation, startScreen } from './navigation';
import { isControlKeyHeld } from './gameSpeed';

// At normal speed the sweep matches se_time_ability01. The hands and wipe
// share one clock even while Phaser is paused or restarting the battle.
const SWEEP_MS = 1850;
const DIM_MS = 120;
const HAND_FADE_MS = 100;

function clockHand(url: string): HTMLImageElement {
  const hand = document.createElement('img');
  hand.alt = '';
  hand.draggable = false;
  hand.src = url;
  // Both sprites share a canvas. The pivot is 3/15 of its height above the bottom.
  hand.style.cssText = 'position:absolute;left:50%;top:50%;height:60%;width:auto;max-width:none;pointer-events:none;transform-origin:50% 80%';
  return hand;
}

export function playTurnRewind(scene: Phaser.Scene, restore: () => void, onRevealed: () => void, fromBlack = false): void {
  const { game, events } = scene;
  const release = holdNavigation(game);
  const overlay = createTransitionLayer(game);
  const { layer } = overlay;
  const oldFrame = document.createElement('div');
  oldFrame.style.cssText = 'position:absolute;inset:0;background:#09060e';
  const hands = document.createElement('div');
  hands.style.cssText = 'position:absolute;inset:0;opacity:0;pointer-events:none';
  const minute = clockHand(minuteUrl);
  const hour = clockHand(hourUrl);
  hands.append(minute, hour);
  let stoppedAt: number | undefined;
  const before = document.createElement('canvas');
  let previous = performance.now(), elapsed = 0, rushing = false;
  let dim: Animation | undefined;
  // Even at maximum speed leave a short fade after the hands reach their final angle.
  const speed = () => rushing ? (stoppedAt === undefined ? 12 : 2) : isControlKeyHeld() ? 2 : 1;
  const advance = () => {
    const now = performance.now();
    const rate = speed();
    elapsed += (now - previous) * rate;
    previous = now;
    if (dim && dim.playbackRate !== rate) dim.playbackRate = rate;
  };
  layer.onpointerdown = event => {
    if (event.button !== 0) return;
    event.preventDefault();
    advance(); // Never multiply time spent waiting for the restored scene by the new rate.
    rushing = true;
  };
  // Keep rendering the final frame but freeze timers, input and tweens immediately.
  events.emit('turn-rewind-start');
  if (!fromBlack) scene.sys.pause();
  const restoreBgm = beginRewindBgm();
  const releaseSe = beginExclusiveSe(TURN_REWIND_SE);

  const finish = () => {
    game.events.off('postrender', capture);
    game.events.off('destroy', finish);
    events.off('create', ready);
    events.off('render', sweep);
    events.off('shutdown', finish);
    layer.onpointerdown = null;
    releaseSe?.();
    restoreBgm();
    overlay.unbind();
    layer.remove();
    release();
  };
  const sweep = () => {
    advance();
    if ((!fromBlack && !before.parentNode) || (stoppedAt !== undefined && elapsed - stoppedAt >= HAND_FADE_MS)) {
      finish();
      onRevealed();
      return;
    }
    if (stoppedAt !== undefined) {
      hands.style.opacity = String(1 - (elapsed - stoppedAt) / HAND_FADE_MS);
      return;
    }
    if (elapsed <= DIM_MS) return;
    // One angle drives both the centre of the wipe's soft edge and the minute hand.
    const angle = -360 * Math.min(1, (elapsed - DIM_MS) / (SWEEP_MS - DIM_MS));
    minute.style.transform = `translate(-50%, -80%) rotate(${angle}deg)`;
    hour.style.transform = `translate(-50%, -80%) rotate(${angle / 12}deg)`;
    hands.style.opacity = String(Math.min(1, (elapsed - DIM_MS) / HAND_FADE_MS));
    if (elapsed >= SWEEP_MS) {
      oldFrame.style.display = 'none';
      stoppedAt = elapsed;
      return;
    }
    const edge = 360 + angle;
    oldFrame.style.maskImage = `conic-gradient(black ${edge - 1}deg, transparent ${edge + 1}deg)`;
  };
  const ready = () => {
    events.once('shutdown', finish);
    events.on('render', sweep);
  };
  const capture = () => {
    // Copy once, after Phaser flushes the UI and before WebGL clears the buffer.
    before.width = game.canvas.width;
    before.height = game.canvas.height;
    const ctx = before.getContext('2d');
    if (ctx) {
      ctx.drawImage(game.canvas, 0, 0);
      before.style.cssText = 'width:100%;height:100%;filter:brightness(0.74) blur(4.5px)';
      oldFrame.append(before);
      layer.append(oldFrame, hands);
      dim = before.animate([{ filter: 'brightness(1) blur(0px)' }, { filter: before.style.filter }], DIM_MS);
      if (dim) dim.playbackRate = speed();
    }
    // The intentional restart shuts down the old scene. Keep the frame until
    // the restored scene can actually render, including during asset loading.
    events.off('shutdown', finish);
    events.once('create', ready);
    restore();
  };
  game.events.once('destroy', finish);
  if (fromBlack) {
    layer.append(oldFrame, hands);
    ready();
  } else {
    events.once('shutdown', finish);
    game.events.once('postrender', capture);
  }
}

/** The retry button already painted the screen black. Sweep it away over the restored battle. */
export function retryWithRewind(scene: Phaser.Scene, data: object, stop: string[] = []): void {
  startScreen(scene, 'BattleScene', { ...data, retryRewind: true }, stop, target => {
    playTurnRewind(target, () => {}, () => target.events.emit('retry-revealed'), true);
  });
}
