import type Phaser from 'phaser';
import { TURN_REWIND_SE } from '../data/soundEffects';
import { beginRewindBgm } from '../platform/bgm';
import { beginExclusiveSe } from '../platform/soundEffects';
import { createTransitionLayer, holdNavigation } from './navigation';

// se_time_ability01 lasts 1.88 s. Keep the same timing with SE muted or Ctrl held.
const SWEEP_MS = 1850;
const DIM_MS = 120;

export function playTurnRewind(scene: Phaser.Scene, restore: () => void, onRevealed: () => void): void {
  const { game, events } = scene;
  const release = holdNavigation(game);
  const overlay = createTransitionLayer(game);
  const { layer } = overlay;
  const before = document.createElement('canvas');
  const start = performance.now();
  // Keep rendering the final frame but freeze timers, input and tweens immediately.
  events.emit('turn-rewind-start');
  scene.sys.pause();
  const restoreBgm = beginRewindBgm();
  const releaseSe = beginExclusiveSe(TURN_REWIND_SE);

  const finish = () => {
    game.events.off('postrender', capture);
    game.events.off('destroy', finish);
    events.off('create', ready);
    events.off('render', sweep);
    events.off('shutdown', finish);
    releaseSe?.();
    restoreBgm();
    overlay.unbind();
    layer.remove();
    release();
  };
  const sweep = () => {
    const elapsed = performance.now() - start;
    if (elapsed >= SWEEP_MS || !before.parentNode) {
      finish();
      onRevealed();
      return;
    }
    if (elapsed <= DIM_MS) return;
    // CSS angles start at noon and increase clockwise. Shrink the opaque old frame
    // from 360° to 0° to reveal the restored battle in the opposite direction.
    const edge = 360 * (SWEEP_MS - elapsed) / (SWEEP_MS - DIM_MS);
    layer.style.maskImage = `conic-gradient(black ${edge}deg, transparent ${edge + 2}deg)`;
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
      layer.style.background = '#09060e';
      layer.append(before);
      before.animate([{ filter: 'brightness(1) blur(0px)' }, { filter: before.style.filter }], DIM_MS);
    }
    // The intentional restart shuts down the old scene. Keep the frame until
    // the restored scene can actually render, including during asset loading.
    events.off('shutdown', finish);
    events.once('create', ready);
    restore();
  };
  events.once('shutdown', finish);
  game.events.once('destroy', finish);
  game.events.once('postrender', capture);
}
