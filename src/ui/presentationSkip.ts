import type Phaser from 'phaser';
import { isControlKeyHeld } from './gameSpeed';

/** One presentation phase. Only the registered visual clocks finish early.
 * The owning battle action continues through its normal awaits and finalizers. */
export class PresentationSkip {
  private readonly controller = new AbortController();
  readonly signal = this.controller.signal;
  get skipped() { return this.signal.aborted; }

  constructor(private scene: Phaser.Scene, private allowed: () => boolean, voiceWait: boolean) {
    scene.game.canvas.addEventListener('pointerdown', this.press, true);
    scene.events.once('shutdown', this.close);
    if (voiceWait) this.skipOnControl();
  }

  skipOnControl() {
    if (this.skipped) return;
    this.scene.events.on('preupdate', this.checkSpeed);
    this.checkSpeed();
  }

  private press = (event: PointerEvent) => {
    if (event.button !== 0 || !this.allowed() || this.scene.game.scene.getScenes(true).slice(-1)[0] !== this.scene) return;
    // Suppress the compatibility mousedown/up pair before Phaser can queue a card.
    event.preventDefault();
    event.stopImmediatePropagation();
    this.skip();
  };

  private checkSpeed = () => {
    if (isControlKeyHeld() && this.allowed()) this.skip();
  };

  private skip() {
    this.close();
    this.controller.abort();
  }

  close = () => {
    this.scene.game.canvas.removeEventListener('pointerdown', this.press, { capture: true });
    this.scene.events.off('preupdate', this.checkSpeed);
    this.scene.events.off('shutdown', this.close);
  };

  /** Use only on tweens whose completion handler explicitly restores the end state. */
  track(tween: Phaser.Tweens.Tween) {
    if (this.skipped) { tween.complete(); return; }
    const finish = () => tween.complete();
    const remove = () => this.signal.removeEventListener('abort', finish);
    tween.once('complete', remove);
    tween.once('stop', remove);
    this.signal.addEventListener('abort', finish, { once: true });
  }

  wait(ms: number): Promise<void> {
    if (this.skipped) return Promise.resolve();
    return new Promise(resolve => {
      const timer = this.scene.time.delayedCall(ms, () => {
        this.signal.removeEventListener('abort', skip);
        resolve();
      });
      const skip = () => { timer.remove(false); resolve(); };
      this.signal.addEventListener('abort', skip, { once: true });
    });
  }
}
