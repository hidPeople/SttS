import type Phaser from 'phaser';
import { crayonArtwork, drawCrayon, paintCanvas } from './crayonMaterial';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './layout';

const INK = 0xac246d;
const PAINT_MS = 175, HOLD_MS = 45, REVEAL_MS = 300;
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

export function openPanel(scene: Phaser.Scene, show: Action): void {
  navigate(scene, show);
}

export function startScreen(scene: Phaser.Scene, key: string, data?: object, stop: string[] = []): void {
  navigate(scene, () => {
    for (const other of new Set(stop)) if (other !== scene.scene.key) scene.scene.stop(other);
    scene.scene.start(key, data);
  }, key);
}

// launch/pause (save browser) uses the same transition as start/stop.
export function navigate(scene: Phaser.Scene, change: Action, destination?: string): void {
  if (!pressed || pressed.scene !== scene || !('getBounds' in pressed)) { change(); return; }
  const button = pressed as Phaser.GameObjects.Image | Phaser.GameObjects.Text;
  const target = destination && destination !== scene.scene.key ? scene.scene.get(destination) : undefined;
  const effect = paintSelection(scene, button);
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
  const duration = PAINT_MS + (target ? HOLD_MS : 0);
  animate(duration, progress => {
    effect.paint(Math.min(1, progress * duration / PAINT_MS), !!target);
  }, () => {
    if (!scene.sys.isActive()) { finish(); return; }
    if (!target) { finish(); change(); return; }
    // Keep the old screen covered through preload and the first real render.
    scene.events.off('shutdown', finish);
    target.events.once('create', created);
    target.events.once('resume', created);
    try { change(); } catch (error) { finish(); throw error; }
  });
}

// A short-lived layer above the game canvas survives scene shutdown and stays
// out of save snapshots. Only the button-sized canvases need any paint work.
function paintSelection(scene: Phaser.Scene, button: Phaser.GameObjects.Image | Phaser.GameObjects.Text) {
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
  const base = canvas(x, y, w, h);
  if (button.type === 'Image') base.getContext('2d')!.drawImage(button.frame.source.image as CanvasImageSource, 0, 0, w, h);
  const ink = canvas(x, y, w, h);
  drawCrayon(scene, ink.getContext('2d')!, crayonArtwork(w, h, 'button'), INK);
  ink.style.clipPath = 'inset(0 100% 0 0)';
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
  const radius = Math.hypot(Math.max(cx, SCREEN_WIDTH - cx), Math.max(cy, SCREEN_HEIGHT - cy));
  return {
    paint(progress: number, darken: boolean) {
      const edge = progress * 112 - 6;
      ink.style.clipPath = `polygon(0 0, ${edge + 2}% 0, ${edge}% 22%, ${edge + 4}% 48%, ${edge - 1}% 72%, ${edge + 1}% 100%, 0 100%)`;
      if (darken) shade.style.opacity = String(Math.min(1, progress * 1.25));
    },
    reveal(progress: number) {
      const edge = 170 * scale;
      const outer = (1 - (1 - progress) ** 2) * (radius * scale + edge);
      layer.style.maskImage = `radial-gradient(circle at ${cx * 100 / SCREEN_WIDTH}% ${cy * 100 / SCREEN_HEIGHT}%, transparent ${outer - edge}px, black ${outer}px)`;
    },
    remove() {
      window.removeEventListener('keydown', blockKey, true);
      window.removeEventListener('resize', fit);
      layer.remove();
    },
  };
}
