import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createServer } from 'vite';
import { existsSync, readdirSync } from 'node:fs';

test('click effects use numbered assets, logical coordinates and independent lifetimes', async t => {
  const folder = 'assets/image/ui';
  const files = existsSync(folder) ? readdirSync(folder).filter(name => /^Click\d+\.png$/.test(name)) : [];
  if (files.length < 4) return t.skip('Click artwork is not installed');
  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  t.after(() => server.close());
  const { installClickEffects } = await server.ssrLoadModule('/src/ui/clickEffects.ts');
  const sources = [], active = new Set(), events = new EventEmitter();
  const layer = {
    style: {}, setAttribute() {}, append(img) { active.add(img); }, remove() { this.removed = true; },
  };
  const doc = Object.assign(new EventTarget(), {
    body: { append(node) { assert.equal(node, layer); } },
    createElement(tag) {
      if (tag === 'div') return layer;
      const image = {
        style: {}, cloneNode() { return { ...this, style: {} }; },
        animate(frames, ms) { this.frames = frames; this.ms = ms; return this; },
        remove() { active.delete(this); },
      };
      sources.push(image);
      return image;
    },
  });
  const canvas = { ownerDocument: doc, getBoundingClientRect: () => ({ left: 40, top: 90, width: 640, height: 360 }) };
  installClickEffects({ canvas, events });
  assert.deepEqual(sources.map(img => img.src.split('/').at(-1)).sort(), files.sort());
  const press = (button, clientX = 360) => doc.dispatchEvent(Object.assign(new Event('pointerdown'), { button, clientX, clientY: 270 }));
  press(0, 39); press(0, 680); press(1);
  assert.equal(active.size, 0);
  press(0);
  const first = [...active];
  assert.ok([3, 4].includes(first.length));
  assert.equal(new Set(first.map(img => img.src)).size, first.length);
  for (const img of first) {
    assert.deepEqual([img.style.left, img.style.top], ['640px', '360px']);
    assert.equal(img.ms, 500);
    assert.deepEqual(img.frames.map(frame => frame.opacity), [0, 1, 0]);
    assert.notEqual(img.frames[0].transform, img.frames.at(-1).transform);
    const scale = Number(img.frames[0].transform.match(/scale\(([^)]+)\)/)[1]);
    assert.ok(scale >= 0.8 && scale <= 1.2);
  }
  press(2);
  first.forEach(img => img.onfinish());
  assert.ok([3, 4].includes(active.size));
  for (const img of active) img.oncancel();
  events.emit('destroy');
  press(0);
  assert.equal(active.size, 0);
  assert.ok(layer.removed);
});
