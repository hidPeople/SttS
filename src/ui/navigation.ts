import type Phaser from 'phaser';
import { crayonArtwork, drawCrayon, paintCanvas, repaintButton } from './crayonMaterial';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './layout';

const INK = 0xac246d;
const PAINT_MS = 175, REVEAL_MS = 300;
type Button = Phaser.GameObjects.GameObject;
type Action = () => void;
const transitioning = new WeakSet<Phaser.Game>();
let pressed: Button | undefined;

// Only the synchronous navigation request belongs to the press. Page changes,
// sliders and toggles never request a panel or a new screen.
export function activateButton(button: Button, action: Action, menu = false): void {
  if (transitioning.has(button.scene?.game)) return;
  const previous = pressed;
  pressed = button;
  try {
    if (menu) openPanel(button.scene, action);
    else action();
  } finally { pressed = previous; }
}

/** Keep the initiating button local to a successful asynchronous action. */
export function deferButtonAction(action: Action): Action {
  const button = pressed;
  return () => {
    if (!button) action();
    else if (button.active) activateButton(button, action);
  };
}

export function openPanel(scene: Phaser.Scene, show: Action): void {
  navigate(scene, show);
}

export function startScreen(scene: Phaser.Scene, key: string, data?: object, stop: string[] = []): void {
  navigate(scene, () => {
    for (const other of new Set(stop)) if (other !== scene.scene.key) scene.scene.stop(other);
    scene.scene.start(key, data);
  }, key, true);
}

// A fresh scene can start its entrance on the transition layer, before preload.
// A resumed scene already has its own visuals and must not replay the entrance.
export type EntranceImage = (source: HTMLImageElement | HTMLCanvasElement, x: number, y: number, scale: number) => HTMLCanvasElement;
type Screen = Phaser.Scene & { beginEntrance?: (source: Phaser.Scene, image: EntranceImage, blackout: Action) => Action | undefined };

// launch/pause (save browser) uses the same transition as start/stop.
export function navigate(scene: Phaser.Scene, change: Action, destination?: string, fresh = false): void {
  if (!pressed || pressed.scene !== scene || !('getBounds' in pressed)) { change(); return; }
  const button = pressed as Phaser.GameObjects.Image | Phaser.GameObjects.Text;
  // Restarting a battle also replaces the whole screen, with the same scene key.
  const target: Screen | undefined = destination ? scene.scene.get(destination) : undefined;
  const parent = panelScopes.get(scene);
  const effect = paintSelection(scene, button);
  let fadeOut = !!target;
  const endEntrance = fresh ? target?.beginEntrance?.(scene, effect.image, () => {
    fadeOut = false;
    effect.blackout();
  }) : undefined;
  const game = scene.game;
  transitioning.add(game);
  let frame = 0;
  const finish = () => {
    cancelAnimationFrame(frame);
    transitioning.delete(game);
    scene.events.off('shutdown', finish);
    target?.events.off('create', created);
    target?.events.off('resume', created);
    target?.events.off('render', reveal);
    target?.events.off('shutdown', finish);
    game.events.off('destroy', finish);
    endEntrance?.();
    effect.remove();
  };
  const animate = (duration: number, draw: (progress: number) => void, done: Action) => {
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      draw(progress);
      if (progress < 1) frame = requestAnimationFrame(step);
      else done();
    };
    frame = requestAnimationFrame(step);
  };
  const reveal = () => animate(REVEAL_MS, effect.reveal, finish);
  const created = () => {
    target!.events.off('resume', created);
    target!.events.off('create', created);
    target!.events.once('shutdown', finish);
    target!.events.once('render', reveal);
  };
  scene.events.once('shutdown', finish);
  game.events.once('destroy', finish);
  animate(PAINT_MS, progress => {
    effect.paint(progress, fadeOut);
  }, () => {
    if (!scene.sys.isActive()) { finish(); return; }
    if (!target) {
      try {
        change();
        if (button.active && button.type === 'Image') effect.hold(parent);
      } finally { finish(); }
      return;
    }
    // Keep the old screen covered through preload and the first real render.
    scene.events.off('shutdown', finish);
    target.events.once('create', created);
    target.events.once('resume', created);
    try { change(); } catch (error) { finish(); throw error; }
  });
}

type Scope = Phaser.GameObjects.Container | undefined;
const panelScopes = new WeakMap<Phaser.Scene, Scope>();
const panelPaints = new WeakMap<Phaser.Scene, Set<(scope: Scope) => void>>();
const cancelPaint = new WeakMap<Button, Action>();
let nextPaint = 0;

// The keyboard and pointer controls share the same modal boundaries. A nested
// page keeps the outer button selected until its original scope returns.
export function syncPanelScope(scene: Phaser.Scene, scope: Scope): void {
  panelScopes.set(scene, scope);
  for (const update of panelPaints.get(scene) ?? []) update(scope);
}

type Artwork = ReturnType<typeof crayonArtwork>;
type PaintButton = Phaser.GameObjects.Image & { readonly brushArtwork?: Artwork };

// While a panel is open, paint in Phaser at the button's own depth, below the
// panel shade. Never change a cached texture shared with other buttons.
function holdPaint(button: PaintButton, ink: HTMLCanvasElement, parent: Scope, selectedArt: Artwork) {
  const scene = button.scene;
  const paints = panelPaints.get(scene) ?? new Set<(scope: Scope) => void>();
  panelPaints.set(scene, paints);
  // The original is still hidden here, so the return can use fresh strokes
  // without triggering a second, independent animation on the button.
  if ('regenerate' in button && typeof button.regenerate === 'function') button.regenerate();
  const original = button.texture;
  const returnArt = button.brushArtwork ?? selectedArt;
  const texture = scene.textures.createCanvas('panel-paint-' + nextPaint++, ink.width, ink.height)!;
  texture.context.drawImage(ink, 0, 0);
  texture.refresh();
  let tween: Phaser.Tweens.Tween | undefined;
  const clean = (destroyed?: Button) => {
    tween?.stop();
    paints.delete(update);
    cancelPaint.delete(button);
    button.off('destroy', clean);
    if (!destroyed && button.active) button.setTexture(original.key);
    scene.textures.remove(texture.key);
  };
  const update = (scope: Scope) => {
    if (scope !== parent) {
      button.setTexture(texture.key);
      return;
    }
    // The settings menu briefly closes for the save screenshot.
    if (transitioning.has(scene.game)) {
      button.setTexture(original.key);
      return;
    }
    paints.delete(update);
    const state = { progress: 0 };
    tween = scene.tweens.add({
      targets: state, progress: 1, duration: PAINT_MS,
      onUpdate: () => {
        repaintButton(scene, texture.context, { image: ink, art: selectedArt },
          { image: original.getSourceImage() as CanvasImageSource, art: returnArt }, state.progress);
        texture.refresh();
      },
      onComplete: () => { tween = undefined; clean(); },
    });
  };
  button.setTexture(texture.key);
  paints.add(update);
  button.once('destroy', clean);
  cancelPaint.set(button, clean);
}

// A short-lived layer above the game canvas survives scene shutdown and stays
// out of save snapshots. Only the button-sized canvases need any paint work.
function paintSelection(scene: Phaser.Scene, button: Phaser.GameObjects.Image | Phaser.GameObjects.Text) {
  cancelPaint.get(button)?.();
  const bounds = button.getBounds();
  const { x, y, width: w, height: h, centerX: cx, centerY: cy } = bounds;
  const layer = document.createElement('div');
  const shade = document.createElement('div');
  layer.style.cssText = 'position:fixed;z-index:2147483647;overflow:hidden;touch-action:none;cursor:default';
  shade.style.cssText = 'position:absolute;inset:0;background:#09060e;opacity:0';
  layer.append(shade);
  let scale = 1;
  const fit = () => {
    const rect = scene.game.canvas.getBoundingClientRect();
    scale = rect.width / SCREEN_WIDTH;
    Object.assign(layer.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
  };
  fit();
  const canvas = (left: number, top: number, width: number, height: number, resolution = 1) => {
    const surface = paintCanvas(width * resolution, height * resolution);
    surface.style.cssText = `position:absolute;left:${left * 100 / SCREEN_WIDTH}%;top:${top * 100 / SCREEN_HEIGHT}%;width:${width * 100 / SCREEN_WIDTH}%;height:${height * 100 / SCREEN_HEIGHT}%`;
    layer.append(surface);
    return surface;
  };
  const surface = canvas(x, y, w, h);
  const base = paintCanvas(w, h);
  const originalAlpha = button.alpha;
  if (button.type === 'Image') {
    base.getContext('2d')!.drawImage(button.frame.source.image as CanvasImageSource, 0, 0, w, h);
    button.setAlpha(0);
    if ('setHoverColor' in button && typeof button.setHoverColor === 'function') button.setHoverColor();
  }
  const ink = paintCanvas(w, h);
  const selectedArt = crayonArtwork(w, h, 'button');
  const oldArt = (button as PaintButton).brushArtwork ?? selectedArt;
  drawCrayon(scene, ink.getContext('2d')!, selectedArt, INK);
  const context = surface.getContext('2d')!;
  context.drawImage(base, 0, 0);
  const preview = button.getData('selectionPreview') as Phaser.GameObjects.Container | undefined;
  for (const child of preview?.list ?? []) {
    if (child.type !== 'Image') continue;
    const image = child as Phaser.GameObjects.Image;
    const box = image.getBounds();
    const thumbnail = canvas(box.x, box.y, box.width, box.height);
    thumbnail.getContext('2d')!.drawImage(image.frame.source.image as CanvasImageSource, 0, 0, thumbnail.width, thumbnail.height);
  }
  // Text may be a sibling in a shared panel, or the button itself.
  for (const child of button.parentContainer?.list ?? [button]) {
    if (child.type !== 'Text' || !child.active) continue;
    const text = child as Phaser.GameObjects.Text;
    const box = text.getBounds();
    if (!text.visible || !bounds.contains(box.centerX, box.centerY)) continue;
    const label = canvas(box.x, box.y, box.width, box.height, text.style.resolution);
    label.getContext('2d')!.drawImage(text.canvas, 0, 0, label.width, label.height);
  }
  const blockKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.key.startsWith('F')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  // Phaser also listens for mouse releases on window, outside its canvas.
  layer.onmousedown = layer.onmouseup = event => event.stopPropagation();
  layer.oncontextmenu = event => event.preventDefault();
  window.addEventListener('keydown', blockKey, true);
  window.addEventListener('resize', fit);
  document.body.append(layer);
  let held = false;
  const radius = Math.hypot(Math.max(cx, SCREEN_WIDTH - cx), Math.max(cy, SCREEN_HEIGHT - cy));
  return {
    blackout() {
      shade.style.background = '#000';
      shade.style.opacity = '1';
    },
    image(source: HTMLImageElement | HTMLCanvasElement, x: number, y: number, size: number) {
      const width = source.width * size, height = source.height * size;
      const element = canvas(x - width / 2, y - height / 2, width, height);
      element.getContext('2d')!.drawImage(source, 0, 0, element.width, element.height);
      return element;
    },
    paint(progress: number, darken: boolean) {
      repaintButton(scene, context, { image: base, art: oldArt }, { image: ink, art: selectedArt }, progress);
      if (darken) shade.style.opacity = String(Math.min(1, progress * 1.25));
    },
    reveal(progress: number) {
      const edge = 170 * scale;
      const outer = (1 - (1 - progress) ** 2) * (radius * scale + edge);
      layer.style.maskImage = `radial-gradient(circle at ${cx * 100 / SCREEN_WIDTH}% ${cy * 100 / SCREEN_HEIGHT}%, transparent ${outer - edge}px, black ${outer}px)`;
    },
    hold(parent: Scope) {
      holdPaint(button as PaintButton, ink, parent, selectedArt);
      held = true;
    },
    remove() {
      if (button.active && button.type === 'Image') button.setAlpha(originalAlpha);
      window.removeEventListener('keydown', blockKey, true);
      window.removeEventListener('resize', fit);
      if (!held) { layer.remove(); return; }
      // Keep the last painted frame until Phaser presents the same ink under the modal.
      const detach = () => {
        scene.events.off('render', detach);
        scene.events.off('shutdown', detach);
        layer.remove();
      };
      scene.events.once('render', detach);
      scene.events.once('shutdown', detach);
    },
  };
}
