import { pointerActionHandled } from './pointerActions';
import type Phaser from 'phaser';
import { NOVEL_CONTROLS } from '../data/conversations';
import { isControlKeyHeld } from './gameSpeed';

export type NovelAction = 'advance' | 'log' | 'hide';
const actions: NovelAction[] = ['advance', 'log', 'hide'];

/** Isolate conversation bindings from battle navigation; dispose restores all listeners. */
export class ConversationControls {
  private held = new Set<string>();
  private nextSkip = 0;
  private stopClicks = new Set<number>();
  constructor(private scene: Phaser.Scene, private host: {
    enabled: () => boolean;
    interaction?: () => boolean | void;
    skipTransition?: () => boolean;
    owns: (object: Phaser.GameObjects.GameObject) => boolean;
    action: (action: NovelAction) => void;
    skip: () => void;
    scrollLog: (delta: number) => boolean;
    scrollControl?: (pointer: Phaser.Input.Pointer, delta: number) => boolean;
  }) {
    window.addEventListener('keydown', this.keyDown, true);
    window.addEventListener('keyup', this.keyUp, true);
    window.addEventListener('blur', this.reset);
    scene.game.canvas.addEventListener('pointerdown', this.pointerDown, true);
    scene.game.canvas.addEventListener('mousedown', this.consumeStopClick, true);
    window.addEventListener('mouseup', this.consumeStopClick, true);
    document.addEventListener('visibilitychange', this.reset);
    scene.game.canvas.addEventListener('contextmenu', this.preventMenu);
    scene.game.canvas.addEventListener('mousedown', this.preventSideNavigation, true);
    scene.game.canvas.addEventListener('mouseup', this.preventSideNavigation, true);
    scene.game.canvas.addEventListener('auxclick', this.preventSideNavigation, true);
    scene.input.on('pointerup', this.pointerUp, this);
    scene.input.on('wheel', this.wheel, this);
    scene.events.on('update', this.update, this);
  }
  private enabled(): boolean {
    return this.scene.game.scene.getScenes(true).slice(-1)[0] === this.scene && this.host.enabled();
  }
  private interaction = (): boolean => this.host.interaction?.() === true;
  private pointerDown = (event: PointerEvent): void => {
    this.stopClicks.delete(event.button);
    const enabled = this.enabled();
    const stopped = this.interaction();
    if (!enabled) return;
    const skipped = event.button === 0 && this.host.skipTransition?.();
    if (stopped || skipped) {
      this.stopClicks.add(event.button);
      event.preventDefault();
    }
  };
  // Consume the whole mouse gesture before Phaser dispatches it to buttons or page navigation.
  // Listen for release on window so releasing outside the canvas cannot leave a stale stop click.
  private consumeStopClick = (event: MouseEvent): void => {
    if (!this.stopClicks.has(event.button)) return;
    if (event.type === 'mouseup') this.stopClicks.delete(event.button);
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  private keyDown = (event: KeyboardEvent): void => {
    this.interaction();
    if (!this.enabled() || event.altKey || event.metaKey || (event.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName))) return;
    const skip = NOVEL_CONTROLS.skip.keys.includes(event.code);
    const action = actions.find(action => NOVEL_CONTROLS[action].keys.includes(event.code));
    if (!skip && !action) return;
    event.preventDefault();
    // Ctrl also reaches the shared game-speed listener, so fades/tweens run at 2x.
    // Other bindings stay isolated from battle/menu confirmation.
    if (!skip || event.key !== 'Control') event.stopImmediatePropagation();
    if (skip) this.held.add(event.code);
    else if (!event.repeat && action) this.host.action(action);
  };
  private keyUp = (event: KeyboardEvent): void => { this.held.delete(event.code); };
  private reset = (): void => { this.interaction(); this.held.clear(); this.stopClicks.clear(); this.nextSkip = 0; };
  private preventMenu = (event: Event): void => { if (this.enabled()) event.preventDefault(); };
  private preventSideNavigation = (event: MouseEvent): void => {
    if (this.enabled() && event.button >= 3 && actions.some(action => NOVEL_CONTROLS[action].buttons.includes(event.button))) event.preventDefault();
  };
  private pointerUp(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]): void {
    if (pointerActionHandled(pointer) || !this.enabled() || !over.some(object => this.host.owns(object))) return;
    const action = actions.find(action => NOVEL_CONTROLS[action].buttons.includes(pointer.button));
    if (action) this.host.action(action);
  }
  private wheel(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[], _dx: number, dy: number): void {
    this.interaction();
    if (!this.enabled() || !dy || !over.some(object => this.host.owns(object))) return;
    if (this.host.scrollLog(dy)) return;
    if (this.host.scrollControl?.(pointer, dy)) return;
    const action = actions.find(action => NOVEL_CONTROLS[action].wheel === (dy > 0 ? 'down' : 'up'));
    if (action) this.host.action(action);
  }
  private update(): void {
    if (!this.enabled()) { this.reset(); return; }
    if (!this.skipping) return;
    const now = this.scene.game.loop.now;
    if (now < this.nextSkip) return;
    this.nextSkip = now + Math.max(16, NOVEL_CONTROLS.skip.intervalMs);
    this.host.skip();
  }

  get skipping(): boolean {
    return this.held.size > 0 || isControlKeyHeld(NOVEL_CONTROLS.skip.keys);
  }
  destroy(): void {
    this.reset();
    window.removeEventListener('keydown', this.keyDown, true);
    window.removeEventListener('keyup', this.keyUp, true);
    window.removeEventListener('blur', this.reset);
    this.scene.game.canvas.removeEventListener('pointerdown', this.pointerDown, true);
    this.scene.game.canvas.removeEventListener('mousedown', this.consumeStopClick, true);
    window.removeEventListener('mouseup', this.consumeStopClick, true);
    document.removeEventListener('visibilitychange', this.reset);
    this.scene.game.canvas.removeEventListener('contextmenu', this.preventMenu);
    this.scene.game.canvas.removeEventListener('mousedown', this.preventSideNavigation, true);
    this.scene.game.canvas.removeEventListener('mouseup', this.preventSideNavigation, true);
    this.scene.game.canvas.removeEventListener('auxclick', this.preventSideNavigation, true);
    this.scene.input.off('pointerup', this.pointerUp, this);
    this.scene.input.off('wheel', this.wheel, this);
    this.scene.events.off('update', this.update, this);
  }
}
