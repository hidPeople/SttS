import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import sharp from 'sharp';
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { preloadConversationGraphite, createConversationGraphite } = await server.ssrLoadModule('/src/ui/conversationGraphite.ts');
const { paintConversationPanel } = await server.ssrLoadModule('/src/ui/conversationPaint.ts');
await server.close();
const folder = 'src/ui/assets/';
const layout = JSON.parse(fs.readFileSync(folder + 'conversation-brush.json'));
const { width, height, variants, steps, columns, previewWidth, previewHeight } = layout;

test('every graphite silhouette fits at its native size, including the history panel', async () => {
  for (const [file, rows, count] of [['dialogue', height, variants], ['log', 615, 1]]) {
    const { data, info } = await sharp(folder + 'conversation-graphite-' + file + '.png')
      .extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [width, rows * count]);
    const profiles = new Set();
    for (let i = 0; i < count; i++) {
      const row = y => data.subarray((i * rows + y) * width, (i * rows + y + 1) * width);
      for (const y of [0, rows - 1]) assert.ok(row(y).every(a => a === 0));
      for (const y of [17, rows - 18]) assert.ok(row(y).some(a => a > 128));
      profiles.add(row(14).toString('base64'));
    }
    assert.equal(profiles.size, count);
  }
});

test('baked intermediate frames deposit more pigment across the opening of each variant', async () => {
  const { data, info } = await sharp(folder + 'conversation-graphite-reveal.webp')
    .extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  assert.ok(info.width <= 2048 && info.height <= 2048);
  for (let variant = 0; variant < variants; variant++) {
    let previous = 0;
    for (let step = 1; step < steps; step++) {
      const frame = variant * (steps - 1) + step - 1;
      const x = frame % columns * (previewWidth + 2) + 1, y = Math.floor(frame / columns) * (previewHeight + 2) + 1;
      let area = 0;
      for (let dy = 0; dy < previewHeight; dy++) for (let dx = 0; dx < previewWidth; dx++) {
        area += data[(y + dy) * info.width + x + dx];
      }
      assert.ok(area > previous, 'each new step advances the strokes');
      previous = area;
    }
  }
});

function setup() {
  const textures = new Map(), loads = [], fills = [];
  let allocations = 0;
  function texture(key, extra = {}) {
    const frames = new Map();
    const result = { key, has: frame => frames.has(frame), add: (frame, ...rect) => frames.set(frame, rect),
      getSourceImage: () => ({ width, height }), ...extra };
    textures.set(key, result);
    return result;
  }
  const scene = {
    textures: {
      exists: key => textures.has(key), get: key => textures.get(key),
      createCanvas(key) {
        allocations++;
        const ctx = { drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray([0x24, 0x2d, 0x3c, 210]) }),
          putImageData: image => fills.push([...image.data]) };
        return texture(key, { getContext: () => ctx, refresh() {} });
      },
    },
    load: { image(key) { loads.push(key); texture(key); } },
    add: { image(x, y, key, frame) {
      assert.ok(textures.has(key));
      return { key, frame, visible: true, setDisplaySize() { return this; }, setVisible(value) { this.visible = value; },
        setTexture(key, frame) { assert.ok(textures.get(key).has(frame)); this.key = key; this.frame = frame; } };
    } },
  };
  return { scene, loads, fills, allocations: () => allocations };
}

test('windows cycle through every shape and share finished and animated textures across reopenings', () => {
  const h = setup();
  preloadConversationGraphite(h.scene);
  preloadConversationGraphite({ ...h.scene });
  assert.equal(h.loads.length, 3);
  const seen = [];
  for (let i = 0; i < variants * 3; i++) {
    const { image, reveal } = createConversationGraphite(h.scene, 1100, 192, 0x202938);
    const complete = [image.key, image.frame];
    seen.push(image.frame);
    reveal(0); assert.equal(image.visible, false);
    reveal(.5); assert.equal(image.visible, true); assert.match(image.key, /reveal$/);
    reveal(1); assert.deepEqual([image.key, image.frame], complete);
  }
  for (let i = 0; i < seen.length; i += variants) assert.equal(new Set(seen.slice(i, i + variants)).size, variants);
  assert.ok(seen.every((v, i) => !i || v !== seen[i - 1]));
  assert.equal(h.allocations(), 0);
  for (let i = 0; i < variants; i++) createConversationGraphite(h.scene, 1100, 192, 0x123456).reveal(.5);
  assert.equal(h.allocations(), 2);
  assert.deepEqual(h.fills.at(-1), [0x16, 0x38, 0x5a, 210]);
  const children = [], paint = { add: node => children.push(node) };
  assert.equal(paintConversationPanel(h.scene, 'graphite', 1100, 610, paint, {}), undefined);
  assert.equal(children[0].key, 'conversation-graphite-log');
  assert.throws(() => createConversationGraphite(h.scene, 800, 400, 0), /Bake a graphite conversation panel/);
});
