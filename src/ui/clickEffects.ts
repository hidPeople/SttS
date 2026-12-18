import { renderScale } from '../models/renderResolution';
import type Phaser from 'phaser';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './layout';

const sources = import.meta.glob<string>('../../assets/image/ui/Click*.png', {
  eager: true, query: '?url', import: 'default',
});

const fullClicks = import.meta.glob<string>('../../assets/image/ui/fhd/Click*.png', {
  eager: true, query: '?url', import: 'default',
});

const SMOKE_MS = 500;
const HOLD_MS = 320; // Switch near the end of the outward motion, while the smoke is still visible.
const HOLD_INTERVAL_MS = 100;
const HOLD_RADIUS = 0.5;

/** One non-interactive layer above scene transitions, outside the save thumbnail. */
export function installClickEffects(game: Phaser.Game): void {
  const doc = game.canvas.ownerDocument;
  const images = Object.entries(sources)
    .filter(([path]) => /\/Click\d+\.png$/.test(path))
    .map(([path, url]) => {
      const image = doc.createElement('img');
      const full = renderScale > 1 && fullClicks[path.replace('/ui/', '/ui/fhd/')];
      image.src = full || url;
      if (full) image.style.width = '42px';
      image.style.cssText = 'position:absolute;opacity:0;pointer-events:none';
      return image;
    });
  if (!images.length) return;

  const layer = doc.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;z-index:2147483647;overflow:hidden;pointer-events:none;transform-origin:0 0';
  layer.style.width = SCREEN_WIDTH + 'px';
  layer.style.height = SCREEN_HEIGHT + 'px';
  doc.body.append(layer);

  type Point = { clientX: number; clientY: number };
  type Press = Point & { timer: number; pullBack?: () => void; buttons: number };
  const presses = new Map<number, Press>();

  const burst = (point: Point, small = false) => {
    const { left, top, width, height } = game.canvas.getBoundingClientRect();
    const x = point.clientX - left, y = point.clientY - top;
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const sx = width / SCREEN_WIDTH, sy = height / SCREEN_HEIGHT;
    layer.style.left = left + 'px';
    layer.style.top = top + 'px';
    layer.style.transform = `scale(${sx}, ${sy})`;

    const count = small ? 1 : Math.min(images.length, Math.random() < 0.5 ? 3 : 4);
    const phase = Math.random() * Math.PI * 2;
    const retract: (() => void)[] = [];
    for (let i = 0; i < count; i++) {
      // Partial shuffle without replacement. Spread the paths over different sectors.
      const pick = i + Math.floor(Math.random() * (images.length - i));
      [images[i], images[pick]] = [images[pick], images[i]];
      const image = images[i].cloneNode() as HTMLImageElement;
      image.style.left = x / sx + 'px';
      image.style.top = y / sy + 'px';
      const angle = phase + (i + Math.random() * 0.6) * 2 * Math.PI / count;
      const distance = (14 + Math.random() * 12) * (small ? HOLD_RADIUS : 1);
      const pose = `rotate(${Math.random() * 360}deg) scale(${0.8 + Math.random() * 0.4})`;
      const transform = (p: number) => `translate(-50%, -50%) translate(${Math.cos(angle) * distance * p}px, ${Math.sin(angle) * distance * p}px) ${pose}`;
      layer.append(image);
      const animation = image.animate([
        { opacity: 0, transform: transform(0) },
        { opacity: 1, transform: transform(0.3), offset: 0.16, easing: 'ease-out' },
        { opacity: 0, transform: transform(1) },
      ], SMOKE_MS);
      animation.onfinish = animation.oncancel = () => image.remove();
      if (!small) retract.push(() => {
        if (!image.isConnected) return;
        // Omit the starting keyframe to blend from the flight in progress, without a style read.
        const half = transform(HOLD_RADIUS);
        image.animate([
          { offset: 0.56, opacity: 0.32, transform: half },
          { opacity: 0, transform: half },
        ], { duration: SMOKE_MS - HOLD_MS, easing: 'ease-out' });
      });
    }
    return () => retract.forEach(move => move());
  };

  const stop = (id: number) => {
    const press = presses.get(id);
    if (press) {
      clearTimeout(press.timer);
      presses.delete(id);
    }
    return press;
  };
  const cancelAll = () => presses.forEach((_, id) => stop(id));
  const down = (event: PointerEvent) => {
    if (event.button !== 0 && event.button !== 2) return;
    const { pointerId, clientX, clientY } = event;
    stop(pointerId);
    const pullBack = burst(event);
    if (!pullBack) return;
    const press: Press = { clientX, clientY, buttons: event.button === 0 ? 1 : 2, timer: 0, pullBack };
    const emit = () => {
      press.pullBack?.();
      press.pullBack = undefined;
      burst(press, true);
      // Schedule only the next puff. Never catch up with a burst after a slow frame.
      press.timer = setTimeout(emit, HOLD_INTERVAL_MS);
    };
    presses.set(pointerId, press);
    press.timer = setTimeout(emit, HOLD_MS);
  };
  const move = (event: PointerEvent) => {
    const press = presses.get(event.pointerId);
    if (!press) return;
    if (!(event.buttons & press.buttons)) {
      stop(event.pointerId);
      return;
    }
    press.clientX = event.clientX;
    press.clientY = event.clientY;
  };
  const up = (event: PointerEvent) => {
    const press = stop(event.pointerId);
    if (press && !press.pullBack) burst(event);
  };
  const cancel = (event: PointerEvent) => stop(event.pointerId);
  const onVisibility = () => { if (doc.hidden) cancelAll(); };
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel };
  const options = { capture: true, passive: true };
  for (const name of Object.keys(listeners) as (keyof typeof listeners)[]) {
    doc.addEventListener(name, listeners[name], options);
  }
  doc.defaultView?.addEventListener('blur', cancelAll);
  doc.addEventListener('visibilitychange', onVisibility);
  game.events.once('destroy', () => {
    cancelAll();
    for (const name of Object.keys(listeners) as (keyof typeof listeners)[]) {
      doc.removeEventListener(name, listeners[name], options);
    }
    doc.defaultView?.removeEventListener('blur', cancelAll);
    doc.removeEventListener('visibilitychange', onVisibility);
    layer.remove();
  });
}
