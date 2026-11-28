import Phaser from 'phaser';
import type { TipPanel } from './tipPanel';

export const TOOLTIP_HOVER_DELAY = 300;

type HoverTarget = { source: Phaser.GameObjects.GameObject; show: () => void };

/** Keep the displayed branch alive while another hover target waits its turn. */
export class HoverTooltip {
  private displayed?: HoverTarget;
  private candidate?: HoverTarget;
  private pointerCandidate = false;
  private timer?: Phaser.Time.TimerEvent;
  private closeTimer?: Phaser.Time.TimerEvent;

  get source(): Phaser.GameObjects.GameObject | undefined {
    return (this.displayed ?? this.candidate)?.source;
  }

  constructor(private scene: Phaser.Scene, private hide: () => void, private panel?: () => TipPanel | undefined) {
    scene.input.on('gameout', this.cancel, this);
    scene.input.on('pointermove', this.pointerMove, this);
    scene.events.on(Phaser.Scenes.Events.PAUSE, this.cancel, this);
    scene.events.on(Phaser.Scenes.Events.SLEEP, this.cancel, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cancel();
      scene.input.off('gameout', this.cancel, this);
      scene.input.off('pointermove', this.pointerMove, this);
      scene.events.off(Phaser.Scenes.Events.PAUSE, this.cancel, this);
      scene.events.off(Phaser.Scenes.Events.SLEEP, this.cancel, this);
    });
  }

  bind(source: Phaser.GameObjects.GameObject, show: () => void): void {
    source.on('keyboardfocus', () => this.request(source, show, false));
    // Pointer navigation emits a synthetic blur/out pair even for icons behind a tip.
    source.on('keyboardblur', (fromPointer?: boolean) => {
      if (!fromPointer) this.cancelSource(source);
    });
    source.on('pointerover', () => this.request(source, show));
    source.on('pointerout', () => this.leaveSource(source));
  }

  request(source: Phaser.GameObjects.GameObject, show: () => void, pointer = true): void {
    this.stopClose();
    if (this.candidate?.source !== source) {
      this.clearCandidate();
      this.candidate = { source, show };
      source.once(Phaser.GameObjects.Events.DESTROY, this.leaveSource, this);
    }
    this.candidate.show = show;
    this.pointerCandidate = pointer;
    if (this.displayed?.source === source) {
      this.displayed.show = show;
      show();
    } else if (!pointer || !this.overBranch()) this.scheduleCandidate();
  }

  private scheduleCandidate(): void {
    if (this.timer || !this.candidate || this.displayed?.source === this.candidate.source) return;
    this.timer = this.scene.time.delayedCall(TOOLTIP_HOVER_DELAY, () => {
      this.timer = undefined;
      const next = this.candidate;
      if (!next || (this.pointerCandidate && this.overBranch())) return;
      for (let target = next.source; target; target = target.parentContainer) {
        if (!target.active || !target.willRender(this.scene.cameras.main)) {
          this.leaveSource(next.source);
          return;
        }
      }
      if (this.displayed) this.dismissDisplayed();
      this.displayed = next;
      next.source.once(Phaser.GameObjects.Events.DESTROY, this.dismissDisplayed, this);
      next.show();
    });
  }

  private overBranch(): boolean {
    const panel = this.panel?.();
    if (!this.displayed || !panel?.visible || !panel.hasLinks) return false;
    const { x, y } = this.scene.input.activePointer;
    return panel.containsTree(x, y);
  }

  private pointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.displayed) return;
    const panel = this.panel?.();
    if (panel?.hasLinks && panel.visit(pointer.x, pointer.y)) {
      this.stopClose();
      if (this.pointerCandidate) this.stopOpening();
    } else if (this.candidate) this.scheduleCandidate();
    else this.scheduleClose();
  }

  private scheduleClose(): void {
    if (!this.displayed || this.candidate || this.closeTimer || this.overBranch()) return;
    this.closeTimer = this.scene.time.delayedCall(TOOLTIP_HOVER_DELAY, () => {
      this.closeTimer = undefined;
      const panel = this.panel?.();
      const pointer = this.scene.input.activePointer;
      if (panel?.visible && pointer && panel.onPathToChild(pointer.x, pointer.y)) return;
      if (!this.candidate && !this.overBranch()) this.dismissDisplayed();
    });
  }

  leaveSource(source: Phaser.GameObjects.GameObject): void {
    if (this.candidate?.source === source) this.clearCandidate();
    this.scheduleClose();
  }

  cancelSource(source: Phaser.GameObjects.GameObject): void {
    if (this.candidate?.source === source) this.clearCandidate();
    if (this.displayed?.source === source) this.dismissDisplayed();
    else this.scheduleClose();
  }

  refreshVisible(): void { this.displayed?.show(); }

  cancelWithin(owner: Phaser.GameObjects.GameObject, pointerOut = false): void {
    for (const entry of [this.candidate, this.displayed]) {
      if (!entry) continue;
      for (let node = entry.source; node; node = node.parentContainer) {
        if (node !== owner) continue;
        if (pointerOut) this.leaveSource(entry.source);
        else this.cancelSource(entry.source);
        break;
      }
    }
  }

  private stopOpening(): void { this.timer?.remove(false); this.timer = undefined; }
  private stopClose(): void { this.closeTimer?.remove(false); this.closeTimer = undefined; }

  private clearCandidate(): void {
    this.stopOpening();
    this.candidate?.source.off(Phaser.GameObjects.Events.DESTROY, this.leaveSource, this);
    this.candidate = undefined;
  }

  private dismissDisplayed(): void {
    this.stopClose();
    this.displayed?.source.off(Phaser.GameObjects.Events.DESTROY, this.dismissDisplayed, this);
    this.displayed = undefined;
    this.hide();
  }

  cancel(): void {
    this.clearCandidate();
    this.dismissDisplayed();
  }
}
