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
    style: {}, setAttribute() {}, append(img) { active.add(img); img.isConnected = true; }, remove() { this.removed = true; },
  };
  const doc = Object.assign(new EventTarget(), {
    defaultView: new EventTarget(),
    body: { append(node) { assert.equal(node, layer); } },
    createElement(tag) {
      if (tag === 'div') return layer;
      const image = {
        style: {}, cloneNode() { return { ...this, style: {} }; },
        animate(frames, ms) {
          if (this.frames) { this.returnFrames = frames; this.returnMs = ms.duration; return {}; }
          this.frames = frames; this.ms = ms; return this;
        },
        remove() { this.isConnected = false; active.delete(this); },
      };
      sources.push(image);
      return image;
    },
  });
  const canvas = { ownerDocument: doc, getBoundingClientRect: () => ({ left: 40, top: 90, width: 640, height: 360 }) };
  t.mock.timers.enable({ apis: ['setTimeout'] });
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
  const release = (clientX = 360) => doc.dispatchEvent(Object.assign(new Event('pointerup'), { button: 0, clientX, clientY: 270 }));
  const finish = () => { for (const img of active) img.onfinish(); };
  const radius = transform => Math.hypot(...transform.match(/translate\(([-.\d]+)px, ([-.\d]+)px\)/).slice(1).map(Number));

  press(0);
  t.mock.timers.tick(319);
  const short = [...active];
  release();
  t.mock.timers.tick(600);
  assert.deepEqual([...active], short);
  assert.ok(short.every(img => !img.returnFrames));
  finish();

  press(0);
  const initial = [...active];
  t.mock.timers.tick(320);
  for (const img of initial) {
    assert.equal(img.returnMs, 180);
    const half = radius(img.frames.at(-1).transform) / 2;
    for (const frame of img.returnFrames) assert.ok(Math.abs(radius(frame.transform) - half) < 1e-6);
    assert.equal(img.returnFrames.at(-1).opacity, 0);
    img.onfinish();
  }
  const firstSmall = [...active];
  assert.equal(firstSmall.length, 1);
  for (const img of firstSmall) {
    assert.equal(img.ms, 500);
    const distance = radius(img.frames.at(-1).transform);
    assert.ok(distance >= 7 && distance <= 13);
  }
  doc.dispatchEvent(Object.assign(new Event('pointermove'), { buttons: 1, clientX: 400, clientY: 240 }));
  t.mock.timers.tick(99);
  assert.deepEqual([...active], firstSmall);
  t.mock.timers.tick(1);
  const next = [...active].slice(firstSmall.length);
  assert.equal(next.length, 1);
  assert.ok(next.every(img => img.style.left === '720px' && img.style.top === '300px'));
  const count = active.size;
  release(420);
  const last = [...active].slice(count);
  assert.ok([3, 4].includes(last.length));
  for (const img of last) {
    assert.equal(img.style.left, '760px');
    assert.equal(img.ms, 500);
    assert.deepEqual(img.frames.map(frame => frame.opacity), [0, 1, 0]);
    assert.ok(radius(img.frames.at(-1).transform) >= 14);
  }
  finish();
  t.mock.timers.tick(1000);
  assert.equal(active.size, 0);

  for (const cancel of [() => doc.dispatchEvent(new Event('pointercancel')), () => doc.defaultView.dispatchEvent(new Event('blur'))]) {
    press(0);
    t.mock.timers.tick(320);
    finish();
    cancel();
    release();
    t.mock.timers.tick(1000);
    assert.equal(active.size, 0);
  }
  press(2);
  t.mock.timers.tick(320);
  finish();
  events.emit('destroy');
  t.mock.timers.tick(600);
  t.mock.timers.reset();
  press(0);
  assert.equal(active.size, 0);
  assert.ok(layer.removed);
});
