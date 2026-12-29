import test from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas, Path2D, DOMMatrix } from '@napi-rs/canvas'
import { project, page, line, plain, fancy, cries } from '../src/model.mjs'
import { items } from '../src/render.mjs'
import { designs, designChange, designPreview, designSample, drawDesign } from '../src/designs.mjs'

Object.assign(globalThis, { Path2D, DOMMatrix, document: { createElement: () => createCanvas(1, 1) } })

test('each design has one use group and a reusable, nonempty canvas sample', () => {
  for (const [key, expected] of Object.entries({ frame: { ...plain, ...fancy }, outline: cries })) {
    const { groups, names } = designs[key]
    assert.deepEqual(names, expected)
    const values = groups.flatMap(([, , ids]) => ids)
    assert.deepEqual(values.sort(), Object.keys(expected).sort())
    for (const value of values) {
      const sample = designSample(key, value)
      assert.equal(designSample(key, value), sample)
      const ctx = sample.getContext('2d')
      assert.ok(
        ctx.getImageData(0, 0, sample.width, sample.height).data.some((v) => v > 0),
        value,
      )
    }
  }
})

test('trying designs keeps other lines, manual positions and keyword rules intact until applied', () => {
  const b = project('test')
  const p = page('page', 'test', 1080, 1500)
  b.pages.push(p)
  const speaker = b.people[0]
  speaker.frame = 'heart'
  b.useRules = true
  const target = { ...line(speaker.id), text: 'ほら！', link: '見て', seed: 123, fill: '#fedcba' }
  p.actors[speaker.id] = { M: { x: 0.3, y: 0.4 } }
  p.scripts.ja = [{ ...line('', 'caption'), text: '朝' }, target, { ...line(), text: 'あっ' }]
  p.scripts.en = [{ ...target, text: 'Hey!' }]
  const context = { source: p, lang: 'ja' }
  const before = structuredClone(b)
  const applied = designPreview(b, target, {}, context)
  assert.equal(applied.item.style.frame, 'zig')
  assert.equal(applied.item.style.outline, 'sharp')
  const candidate = designPreview(b, target, designChange('outline', 'lean', true), context)
  assert.equal(candidate.item.style.frame, 'heart')
  assert.equal(candidate.item.style.outline, 'lean')
  assert.equal(candidate.item.style.fill, target.fill)
  assert.equal(candidate.item.style.layout.length, 2)
  assert.ok(drawDesign(createCanvas(540, 440), candidate))
  assert.deepEqual(b, before)
  Object.assign(target, designChange('outline', 'lean', true))
  assert.equal(target.auto, false)
  assert.deepEqual(candidate.item, items(b, p, 'ja')[1])
  target.fixed = true
  const manual = designPreview(b, target, designChange('frame', 'cloud', true), context)
  assert.equal(manual.item.l.x, target.x)
  assert.equal(manual.item.l.y, target.y)
  assert.equal(manual.item.style.seed, target.seed)
  assert.equal(manual.item.style.outline, 'lean')
  assert.deepEqual(p.scripts.en, before.pages[0].scripts.en)
})

test('default and reset choices use their own scope, and previews never fill in empty or hidden lines', () => {
  const b = project('test')
  const a = b.people[0]
  a.frame = 'milk'
  a.ink = '#abcdef'
  const reset = designChange('frame', '', false)
  assert.deepEqual(reset, { frame: '' })
  assert.equal(designPreview(b, a, reset).item.style.frame, 'oval')
  assert.equal(designPreview(b, a, { frame: 'box' }).item.style.ink, a.ink)
  assert.equal(a.frame, 'milk')
  const rule = b.rules[0]
  assert.equal(designPreview(b, rule, reset).item.style.outline, 'sharp')
  assert.equal(designPreview(b, rule, { outline: '' }).item.style.frame, 'zig')
  assert.equal(rule.outline, 'sharp')
  const source = page('page', 'test', 800, 600)
  const target = { ...line(a.id), hidden: true, frame: 'bare' }
  source.scripts.ja = [target]
  const preview = designPreview(b, target, designChange('frame', '', true), { source, lang: 'ja' })
  assert.equal(preview.item.style.frame, 'milk')
  assert.ok(drawDesign(createCanvas(540, 440), preview))
  assert.equal(target.hidden, true)
  assert.equal(target.text, '')
  assert.equal(target.frame, 'bare')
})
