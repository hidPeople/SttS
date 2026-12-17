import { renderScale } from '../models/renderResolution';
import type Phaser from 'phaser';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './layout';

const sources = import.meta.glob<string>('../../assets/image/ui/Click*.png', {
  eager: true, query: '?url', import: 'default',
});

const fullClicks = import.meta.glob<string>('../../assets/image/ui/fhd/Click*.png', {
  eager: true, query: '?url', import: 'default',
});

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

  const burst = (event: PointerEvent) => {
    if (event.button !== 0 && event.button !== 2) return;
    const { left, top, width, height } = game.canvas.getBoundingClientRect();
    const x = event.clientX - left, y = event.clientY - top;
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const sx = width / SCREEN_WIDTH, sy = height / SCREEN_HEIGHT;
    layer.style.left = left + 'px';
    layer.style.top = top + 'px';
    layer.style.transform = `scale(${sx}, ${sy})`;

    const count = Math.min(images.length, Math.random() < 0.5 ? 3 : 4);
    const phase = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      // Partial shuffle without replacement. Spread the paths over different sectors.
      const pick = i + Math.floor(Math.random() * (images.length - i));
      [images[i], images[pick]] = [images[pick], images[i]];
      const image = images[i].cloneNode() as HTMLImageElement;
      image.style.left = x / sx + 'px';
      image.style.top = y / sy + 'px';
      const angle = phase + (i + Math.random() * 0.6) * 2 * Math.PI / count;
      const distance = 14 + Math.random() * 12;
      const pose = `rotate(${Math.random() * 360}deg) scale(${0.8 + Math.random() * 0.4})`;
      const transform = (p: number) => `translate(-50%, -50%) translate(${Math.cos(angle) * distance * p}px, ${Math.sin(angle) * distance * p}px) ${pose}`;
      layer.append(image);
      const animation = image.animate([
        { opacity: 0, transform: transform(0) },
        { opacity: 1, transform: transform(0.3), offset: 0.16, easing: 'ease-out' },
        { opacity: 0, transform: transform(1) },
      ], 500);
      animation.onfinish = animation.oncancel = () => image.remove();
    }
  };
  doc.addEventListener('pointerdown', burst, { capture: true, passive: true });
  game.events.once('destroy', () => {
    doc.removeEventListener('pointerdown', burst, { capture: true });
    layer.remove();
  });
}
