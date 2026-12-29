import test from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas, Path2D, DOMMatrix } from '@napi-rs/canvas'
import { project, page, line, fancy, plain, cries } from '../src/model.mjs'
import { drawText, drawBase, compose, items, family } from '../src/render.mjs'
Object.assign(globalThis, { Path2D, DOMMatrix, document: { createElement: () => createCanvas(1, 1) } })
const book = project('test'),
  p = page('a', 'b', 720, 540),
  speaker = book.people[0].id
p.actors[speaker] = { M: { x: 0.8, y: 0.5 }, V: { x: 0.4, y: 0.8 } }
const canvas = createCanvas(p.w, p.h),
  ctx = canvas.getContext('2d')
test('static artwork, both writing modes, linked lobes, speech and thought', () => {
  for (const frame of Object.keys({ ...plain, ...fancy })) {
    for (let i = 0; i < 4; i++) {
      const l = {
        ...line(speaker, i % 2 ? 'thought' : 'speech', i < 2),
        text: 'Hello',
        frame,
        link: i === 0 || i === 3 ? 'Two' : '',
        x: 0.5,
        y: 0.5,
        seed: 23,
      }
      p.scripts.ja = [l]
      ctx.clearRect(0, 0, p.w, p.h)
      drawText(ctx, book, p, 'ja')
      assert.ok(
        ctx.getImageData(0, 0, p.w, p.h).data.some((a) => a > 0),
        frame,
      )
    }
  }
  for (const outline of Object.keys(cries)) {
    p.scripts.ja = [
      { ...line(speaker), text: 'Hey!', outline, frame: 'puff' },
      { ...line(speaker), text: 'Yo!', outline, frame: 'heart', x: 0.3 },
    ]
    drawText(ctx, book, p, 'ja')
  }
})
test('both exports preserve base and masks; overlay is removable', () => {
  const original = createCanvas(p.w, p.h),
    c = original.getContext('2d')
  c.fillStyle = 'white'
  c.fillRect(0, 0, p.w, p.h)
  for (let i = 0; i < p.w; i += 4) {
    c.fillStyle = 'black'
    c.fillRect(i, 0, 2, p.h)
  }
  p.mosaic.auto = true
  p.mosaic.pixel = 5
  p.masks = [
    { kind: 'rect', x: 0.1, y: 0.1, w: 0.2, h: 0.2 },
    {
      kind: 'pen',
      points: [
        { x: 0.4, y: 0.4 },
        { x: 0.6, y: 0.3 },
        { x: 0.5, y: 0.6 },
      ],
    },
  ]
  drawBase(ctx, original, p)
  const ref = canvas.toBuffer('image/png')
  assert.notDeepEqual(ref, original.toBuffer('image/png'))
  assert.deepEqual(compose(canvas, book, p, 'ja', false).toBuffer('image/png'), ref)
  p.scripts.ja = [{ ...line(speaker), text: 'Hi' }]
  assert.notDeepEqual(compose(canvas, book, p, 'ja').toBuffer('image/png'), ref)
  assert.deepEqual(canvas.toBuffer('image/png'), ref)
  Object.assign(p.fx, { radial: 80, split: 2, speed: 30, direction: 50, blur: 10 })
  drawBase(ctx, original, p)
  const fx = canvas.toBuffer('image/png')
  assert.ok(!fx.equals(ref))
  assert.ok(compose(canvas, book, p, 'ja', false).toBuffer('image/png').equals(fx))
  assert.ok(!compose(canvas, book, p, 'ja', true).toBuffer('image/png').equals(fx))
})
test('font choices survive measurement for both decorative and plain lettering', () => {
  const b = project('font')
  const a = b.people[0],
    pg = page('test', 'abc', 720, 540)
  a.font = 'abcd.ttf'
  pg.scripts.ja = [
    { ...line(a.id), text: 'Hello', frame: 'milk' },
    { ...line(a.id), text: 'Hi', font: 'serif' },
  ]
  const [first, second] = items(b, pg, 'ja')
  assert.equal(first.style.font, a.font)
  assert.equal(family(first.style.font), '"font-abcd-ttf",sans-serif')
  assert.equal(second.style.font, 'serif')
  assert.ok(first.style.fontSize > 0)
  drawText(ctx, b, pg, 'ja')
})
test('late placement and keyword edits converge across pages and languages while fixed positions persist', async () => {
  const { updateBookLayout, inspect } = await import('../src/render.mjs')
  const b = project('ordering')
  const a = b.people[0].id
  for (const key of ['a', 'b']) {
    const pg = page(key, key, 1200, 900)
    b.pages.push(pg)
    pg.scripts.ja = [
      { ...line(a), text: 'Hi', link: 'Z', seed: 5 },
      { ...line(a), text: 'Hi', fixed: true, x: 0.32, y: 0.88, auto: false, frame: 'heart' },
    ]
    pg.scripts.en = structuredClone(pg.scripts.ja)
  }
  const ordered = structuredClone(b)
  const configure = (bk) => {
    bk.useRules = true
    bk.rules = [{ match: 'Z', frame: 'wing', kind: 'cry', outline: 'twitch' }]
    for (const pg of bk.pages)
      pg.actors[a] = { M: { x: 0.78, y: 0.56 }, B: { x: 0.79, y: 0.65 }, V: { x: 0.76, y: 0.84 } }
  }
  updateBookLayout(b)
  const before = b.pages[0].scripts.ja[0].x
  configure(b)
  configure(ordered)
  updateBookLayout(ordered)
  const pg = b.pages[0]
  const list = inspect(b, pg, 'ja').list
  assert.notEqual(list[0].l.x, before)
  assert.equal(list[0].style.frame, 'wing')
  assert.equal(list[0].style.outline, 'twitch')
  assert.equal(list[1].l.x, 0.32)
  assert.equal(list[1].l.y, 0.88)
  assert.equal(list[1].style.frame, 'heart')
  updateBookLayout(b)
  assert.deepEqual(b, ordered)
  b.rules[0].match = 'absent'
  assert.equal(items(b, pg, 'ja')[0].style.frame, 'oval')
  b.rules[0].match = 'Hi'
  assert.equal(items(b, pg, 'ja')[1].style.frame, 'heart')
  b.rules[0].outline = 'sharp'
  assert.equal(items(b, pg, 'ja')[0].style.outline, 'sharp')
  delete pg.actors[a]
  pg.scripts.ja[1].fixed = false
  const after = items(b, pg, 'ja')[1]
  assert.notEqual(after.l.x, 0.32)
})
test('caption wrapping uses the actual available height, honours explicit breaks and legacy overrides', async () => {
  const { units } = await import('../src/model.mjs')
  const b = project('vertical'),
    pg = page('test', 'abc', 1920, 1080)
  const l = { ...line('', 'caption', true), text: 'あ'.repeat(25) }
  delete l.manualWrap // actual former default
  pg.scripts.ja = [l]
  const read = () => items(b, pg, 'ja')[0]
  const rows = () => read().style.layout[0].rows
  assert.deepEqual(rows(), [l.text])
  assert.equal(read().z, 1.3)
  l.text = 'あ'.repeat(14) + '\n' + 'い'.repeat(18)
  assert.deepEqual(rows(), l.text.split('\n'))
  l.text = 'う'.repeat(60)
  assert.ok(rows().length > 1)
  assert.equal(rows().join(''), l.text)
  assert.ok(read().h <= units(pg).H * 0.9)
  l.text = 'つ'.repeat(12)
  l.wrap = 6
  assert.equal(rows().length, 2)
  l.manualWrap = false
  assert.equal(rows().length, 1)
  l.size = 90
  assert.ok(rows().length > 1)
  l.size = 26
  l.manualWrap = true
  assert.equal(rows().length, 2)
})
test('corner caption never moves to the far side even when blocked or margins differ', async () => {
  const { units } = await import('../src/model.mjs')
  const b = project('corners')
  for (const [w, h] of [
    [1080, 1920],
    [1920, 1080],
    [1024, 1024],
  ]) {
    const pg = page('test', 'abc', w, h),
      { H, W } = units(pg)
    Object.assign(pg.layout, { top: 15, bottom: 1, right: 14, left: 2 })
    pg.actors.a = { M: { x: 0.87, y: 0.2 }, V: { x: 0.87, y: 0.55 } }
    const lock = { ...line('', 'speech'), frame: 'box', text: '固定枠', x: 0.74, y: 0.28, fixed: true, size: 74 }
    pg.scripts.ja = [lock, ...[1, 2].map(() => ({ ...line('', 'caption'), text: 'ナレーション'.repeat(13) }))]
    const [, upper, lower] = items(b, pg, 'ja')
    assert.ok(upper.l.y <= 0.5 && upper.l.x >= 0.5)
    assert.ok(lower.l.y >= 0.5 && lower.l.x <= 0.5)
    for (const { l, w, h } of [upper, lower]) {
      assert.ok(l.y * H - h / 2 >= H * 0.15 - 1e-6)
      assert.ok(l.y * H + h / 2 <= H * 0.99 + 1e-6)
      assert.ok(l.x * W + w / 2 <= W * 0.86 + 1e-6)
      assert.ok(l.x * W - w / 2 >= W * 0.02 - 1e-6)
    }
    assert.equal(lock.y, 0.28)
  }
})
test('horizontal text stays together if it fits and breaks even a single overlong word safely', () => {
  const b = project('horizontal'),
    pg = page('t', 't', 720, 1400)
  const l = { ...line('', 'caption', false), text: 'A long sentence is fine.' }
  pg.scripts.en = [l]
  const rows = () => items(b, pg, 'en')[0].style.layout[0].rows
  assert.deepEqual(rows(), [l.text])
  l.text = 'W'.repeat(140)
  assert.ok(rows().length > 1)
  assert.equal(rows().join(''), l.text)
})
test('focus masks protect the subject while preserving full effects far away', () => {
  const p = page('test', 'abc', 400, 200)
  const img = createCanvas(p.w, p.h),
    c = img.getContext('2d')
  for (let i = 0; i < p.w; i++) {
    c.fillStyle = 'rgb(' + (i % 255) + ',0,' + (i % 255) + ')'
    c.fillRect(i, 0, 1, p.h)
  }
  p.actors.a = { B: { x: 0.25, y: 0.5 } }
  p.main = 'a'
  function read(x) {
    const out = createCanvas(p.w, p.h).getContext('2d')
    drawBase(out, img, p)
    return [...out.getImageData(x, 100, 1, 1).data]
  }
  p.fx.split = 30
  const uniform = read(100),
    far = read(310)
  p.fx.splitFalloff = true
  assert.deepEqual(read(100), [100, 0, 100, 255])
  assert.deepEqual(read(310), far)
  assert.ok(read(200)[0] < 200 && read(200)[0] > 200 + (uniform[0] - 100))
  p.fx.focus = { x: 0.75, y: 0.5 }
  assert.deepEqual(read(100), uniform)
  p.fx.focus = null
  p.fx.split = 0
  p.fx.direction = 85
  c.fillStyle = 'white'
  c.fillRect(100, 0, 1, 200)
  c.fillRect(310, 0, 1, 200)
  const regular = read(310)
  assert.ok(read(100)[1] < 255)
  p.fx.directionFalloff = true
  assert.deepEqual(read(100), [255, 255, 255, 255])
  assert.deepEqual(read(310), regular)
  p.fx.split = 30
  assert.deepEqual(read(100), [255, 255, 255, 255])
})
test('thumbnails use the selected language, masks, effects and the latest automatic V', async () => {
  const { thumbnail, thumbnailStamp } = await import('../src/thumbnails.mjs')
  const { setPart } = await import('../src/model.mjs')
  const b = project('test'),
    p = page('test', 'abc', 1280, 720)
  const a = b.people[0].id
  const img = createCanvas(p.w, p.h),
    c = img.getContext('2d')
  c.fillStyle = 'white'
  c.fillRect(0, 0, p.w, p.h)
  for (let i = 0; i < p.w; i += 32) {
    c.fillStyle = 'black'
    c.fillRect(i, 0, 16, p.h)
  }
  const thumb = (done = true, lang = 'ja') => thumbnail(b, p, lang, done, img)
  const raw = thumb(false),
    originalStamp = thumbnailStamp(b, p, 'ja', false)
  assert.equal(raw.width, 320)
  assert.equal(raw.height, 180)
  const rawBytes = raw.toBuffer('image/png')
  p.actors[a] = { M: { x: 0.5, y: 0.1 }, B: { x: 0.5, y: 0.3 }, V: { x: 0.5, y: 0.5 } }
  p.mosaic.auto = true
  p.mosaic.pixel = 10
  const first = thumb()
  assert.ok(!first.toBuffer('image/png').equals(rawBytes))
  const pixels = (canvas, y) => canvas.getContext('2d').getImageData(154, y, 12, 1).data
  p.actors[a] = setPart(p.actors[a], 'B2', { x: 0.5, y: 0.8 }, true)
  const moved = thumb()
  assert.deepEqual(pixels(moved, 90), pixels(raw, 90))
  assert.notDeepEqual(pixels(moved, 144), pixels(raw, 144))
  const stamp = thumbnailStamp(b, p, 'ja', true)
  p.fx.split = 10
  const fx = thumb().toBuffer('image/png')
  assert.ok(!fx.equals(moved.toBuffer('image/png')))
  assert.notEqual(thumbnailStamp(b, p, 'ja', true), stamp)
  p.scripts.ja = [{ ...line(a), text: 'Test', frame: 'heart' }]
  assert.ok(!thumb().toBuffer('image/png').equals(fx))
  assert.ok(thumb(true, 'en').toBuffer('image/png').equals(fx))
  assert.ok(thumb(false).toBuffer('image/png').equals(rawBytes))
  assert.equal(thumbnailStamp(b, p, 'ja', false), originalStamp)
})
