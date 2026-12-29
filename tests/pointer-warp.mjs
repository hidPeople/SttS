import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import ts from 'typescript';

const model = {};
new Function('exports', ts.transpileModule(fs.readFileSync('src/models/pointerWarp.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText)(model);
const { makeWarpField, PointerWarp } = model;

function patch() {
  const data = new Uint8ClampedArray(120 * 120 * 4);
  for (let y = 10; y < 110; y++) {
    for (let x = 10; x < 110; x++) data[(120 * y + x) * 4 + 3] = 255;
  }
  data[3] = 1;
  return data;
}

test('warp field peaks at the opaque centre, pins contours and ignores faint outliers', () => {
  const data = patch();
  const field = makeWarpField(data, 120, 120);
  assert.deepEqual([field.cx, field.cy, field.rx, field.ry], [60, 60, 50, 50]);
  const at = x => field.weights[60 * 120 + x];
  assert.equal(at(60), 255);
  assert.ok(at(60) > at(80) && at(80) > at(100));
  assert.equal(at(109), 0);
  assert.equal(at(110), 0);
  data[(60 * 120 + 56) * 4 + 3] = 0;
  const hole = makeWarpField(data, 120, 120);
  for (const x of [55, 56, 57]) assert.equal(hole.weights[60 * 120 + x], 0);
  assert.equal(makeWarpField(new Uint8ClampedArray(data.length), 120, 120), undefined);
});

test('only inward entry engages, then mouse travel pulls through centre until exit', () => {
  const field = makeWarpField(patch(), 120, 120);
  const r = new PointerWarp(field), l = new PointerWarp(field);
  r.update(34, 60, 4, 0, 16); // Outside the inner half.
  r.update(38, 60, 0, 0, 16); // Parallax alone.
  r.update(36, 60, -2, 0, 16);
  assert.equal(r.x, 0);
  r.update(40, 60, 4, 0, 16);
  const start = r.x;
  assert.ok(start > 0);
  r.update(70, 60, 30, 0, 16);
  assert.ok(r.x > start && r.x <= 50 * 0.17);
  assert.equal(l.x, 0);
  l.update(60, 77, 0, -10, 16);
  assert.ok(l.y < 0);
  const pulled = r.x;
  r.update(86, 60, 16, 0, 16);
  assert.ok(r.x > 0 && r.x < pulled);
  for (let i = 0; i < 40; i++) r.update(-1, -1, 0, 0, 16);
  assert.equal(r.x, 0);
});

test('faster motion yields a larger overshoot at the same pull, then both settle', () => {
  const field = makeWarpField(patch(), 120, 120);
  function release(step, interval) {
    const warp = new PointerWarp(field);
    for (let x = 36; x <= 84; x += step) warp.update(x, 60, step, 0, interval);
    const initial = warp.x;
    const samples = [];
    for (let i = 0; i < 8; i++) {
      warp.update(84 + step, 60, i === 0 ? step : 0, 0, 100);
      samples.push(warp.x / initial);
    }
    assert.ok(samples[0] < 0 && samples[1] > 0 && samples[1] < -samples[0]);
    assert.equal(samples.at(-1), 0);
    return -samples[0];
  }
  assert.ok(release(8, 12) > release(2, 30));
});

test('click kicks against the dominant pull, including clicks outside the drag ellipse', () => {
  const field = makeWarpField(patch(), 120, 120);
  for (const [dx, dy, axis] of [[12, 3, 'x'], [-3, -12, 'y']]) {
    const warp = new PointerWarp(field);
    warp.update(60, 60, dx, dy, 60);
    const initial = warp[axis];
    assert.ok(initial);
    assert.equal(warp.click(0, 60), false);
    assert.equal(warp.click(94, 60), true);
    warp.update(94, 60, 0, 0, 60);
    assert.ok(warp[axis] * initial < 0);
    assert.ok(Math.abs(warp[axis === 'x' ? 'y' : 'x']) < 0.2);
    warp.update(94, 60, 0, 0, 100);
    assert.ok(warp[axis] * initial > 0);
    warp.update(94, 60, 0, 0, 600);
    assert.deepEqual([warp.x, warp.y], [0, 0]);
  }
});

test('click at rest starts upward and uses elapsed time, including repeated clicks', () => {
  const field = makeWarpField(patch(), 120, 120);
  const a = new PointerWarp(field), b = new PointerWarp(field);
  a.click(60, 60); b.click(60, 60);
  a.update(60, 60, 0, 0, 50);
  for (let i = 0; i < 5; i++) b.update(60, 60, 0, 0, 10);
  assert.ok(a.y < 0 && a.x === 0 && Math.abs(a.y - b.y) < 1e-6);
  a.click(60, 60);
  a.update(60, 60, 0, 0, 50);
  assert.ok(a.y > 0);
});

test('background variants share the field and motion but follow their own visibility and fade', () => {
  const source = fs.readFileSync('src/ui/pointerWarp.ts', 'utf8');
  const code = ts.transpileModule(source.slice(source.indexOf('export function attachPointerLayer')), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const api = {}, field = makeWarpField(patch(), 120, 120), shared = [];
  const prepare = (_scene, _key, _crop, _webgl, reuse) => {
    shared.push(reuse);
    return field;
  };
  new Function('exports', 'prepare', 'PointerWarp', 'pipelineKey', 'logical', code)(api, prepare, PointerWarp, 'warp', value=>value);
  const events = new EventEmitter();
  const list = [];
  const parent = Object.assign(new EventEmitter(), {
    active: true, x: 5, y: -5, getIndex: item => list.indexOf(item),
    addAt: (item, index) => list.splice(index, 0, item),
  });
  const variants = ['normal', 'touch', 'next'].map((key, index) => {
    const base = Object.assign(new EventEmitter(), {
      x: 0, y: 0, parentContainer: parent, scaleX: 1, scaleY: 1, displayOriginX: 0, displayOriginY: 0,
      active: true, visible: index !== 2, alpha: index === 1 ? 0 : 1,
    });
    list.push(base);
    return { base, key };
  });
  const scene = {
    game: { renderer: { gl: {}, pipelines: { has: () => true } } },
    events, input: { mousePointer: { x: 65, y: 55, event: {} }, isOver: true },
    add: { image: (x, y, key) => ({
      key, alpha: 1, setOrigin() { return this; }, setScale() { return this; },
      setVisible(v) { this.visible = v; return this; }, setAlpha(a) { this.alpha = a; },
      setPipeline(_, pull) { this.pull = pull; }, destroy() { this.destroyed = true; },
    }) },
  };
  const click = api.attachPointerLayer(scene, variants, { x: 0, y: 0, width: 120, height: 120 }, () => true);
  assert.deepEqual(shared, [undefined, field, field]);
  const [base, normal, touch, overlay, next, final] = list;
  const tick = () => events.emit('postupdate', 0, 16);
  assert.ok(click(scene.input.mousePointer));
  tick();
  assert.ok(normal.visible && !overlay.visible && !final.visible);
  touch.alpha = 0.45;
  tick();
  assert.equal(overlay.alpha, touch.alpha);
  assert.ok(overlay.visible && overlay.pull === normal.pull && overlay.pull.y < 0);
  for (const outgoing of [base, touch]) {
    outgoing.active = false;
    outgoing.emit('destroy');
  }
  next.visible = true;
  tick();
  assert.ok(normal.destroyed && overlay.destroyed && final.visible);
  assert.ok(click(scene.input.mousePointer));
  parent.emit('destroy');
  assert.equal(events.listenerCount('postupdate'), 0);
});
