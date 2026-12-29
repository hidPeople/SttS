import test from 'node:test'
import { script, mergeScript } from '../src/transfer.mjs'
import assert from 'node:assert/strict'
import { project, page, protection, placement, resolved, line, filename, point } from '../src/model.mjs'
import { ellipseDistance } from '../src/art/ellipse.mjs'
test('single B adds perpendicular breadth even when rotated; fallbacks and disabled guards', () => {
  const p = page('a', 'a', 1200, 1200)
  assert.equal(protection(p).length, 1)
  p.actors.a = { M: { x: 0.1, y: 0.5 } }
  assert.equal(protection(p).length, 2)
  p.actors.a.B = { x: 0.5, y: 0.5 }
  p.actors.a.V = { x: 0.9, y: 0.5 }
  const g = protection(p)
  assert.ok(g.some((e) => ellipseDistance(point(p, { x: 0.5, y: 0.65 }), e) < 1))
  assert.ok(g.every((e) => Number.isFinite(e.rx + e.ry)))
  p.actors.b = { M: { x: 0.1, y: 0.1 } }
  assert.equal(protection(p).length, 5)
  p.layout.guard = false
  assert.equal(protection(p).length, 0)
})
test('caption preset, fixed objects, order, alerts', () => {
  const p = page('a', 'a', 1000, 1000)
  const blocks = ['caption', 'caption', 'speech', 'thought'].map((kind) => ({
    l: { ...line('', kind), text: 'a' },
    style: { kind },
    w: 175,
    h: 90,
  }))
  const [a, b, c, d] = blocks.map((o) => o.l)
  placement(p, blocks, true)
  assert.ok(a.x > 0.8 && a.y < 0.2 && b.x < 0.2 && b.y > 0.8)
  assert.ok(c.x < d.x || c.y < d.y)
  Object.assign(a, { x: 0.5, y: 0.5, fixed: true })
  assert.ok(placement(p, blocks, true).get(a.id).includes('人物と重なり'))
  assert.equal(a.x, 0.5)
  p.layout.guard = false
  assert.equal(placement(p, blocks, true).size, 0)
})
test('speaker styling and word rules can be overridden independently', () => {
  const b = project('Book'),
    actor = b.people[0],
    l = line(actor.id)
  actor.fill = '#aabbcc'
  l.text = '！'
  assert.equal(resolved(b, l).frame, 'oval')
  b.useRules = true
  assert.equal(resolved(b, l).kind, 'cry')
  l.auto = false
  assert.equal(resolved(b, l).fill, actor.fill)
})
test('JSON patch applies by ID without altering layout or partial writes on mismatch', () => {
  const b = project('Work'),
    p = page('a', 'a', 900, 900)
  b.pages.push(p)
  const list = (p.scripts.ja = [line(), line()])
  list[0].text = '試験'
  list[0].fixed = true
  p.scripts.en = structuredClone(list)
  const json = script(b, 'ja')
  json.images[0].lines[0].text = 'test'
  json.images[0].lines[1].link = 'second'
  p.scripts.en.reverse()
  assert.equal(mergeScript(b, json, 'en'), 2)
  assert.equal(p.scripts.en[1].text, 'test')
  assert.equal(p.scripts.en[0].link, 'second')
  assert.equal(p.scripts.en[1].fixed, true)
  assert.equal(list[0].text, '試験')
  json.images[0].lines[0].text = 'new'
  json.images[0].lines[1].id = 'unknown'
  assert.throws(() => mergeScript(b, json, 'en'))
  assert.equal(p.scripts.en[1].text, 'test')
})
test('safe natural numbering supports Japanese and large ranges', () => {
  assert.equal(filename('作品 ', 9, 3, 1), '作品 010.png')
  assert.equal(filename('', 0, 3, 10000), '10000.png')
  for (const s of ['../', 'a?', '\\', 'COM']) assert.throws(() => filename(s, 1, 1, 0))
})

test('pasted text keeps internal spaces, explicit breaks and ignores blank lines', async () => {
  const { paragraphs } = await import('../src/model.mjs')
  assert.deepEqual(paragraphs('あ い\r\n  \nう\\nえ'), ['あ い', 'う\nえ'])
})
test('part assignment uses the top three or four points, in any input order', async () => {
  const { setPart, sortParts, nextPart, automaticParts } = await import('../src/model.mjs')
  const b = project('parts')
  assert.equal(automaticParts(b), true)
  const points = [0.1, 0.41, 0.48, 0.88].map((y, i) => ({ x: 0.1 + i / 10, y }))
  function visit(order, parts) {
    if (order.length === 3) {
      const sorted = order.slice().sort((a, b) => a.y - b.y)
      assert.deepEqual(parts, { M: sorted[0], B: sorted[1], V: sorted[2] })
      assert.equal(nextPart({ ...b, singleB: true }, parts), undefined)
    }
    if (order.length === 4) {
      assert.deepEqual(parts, { M: points[0], B: points[1], B2: points[2], V: points[3] })
      assert.equal(nextPart(b, parts), undefined)
      return
    }
    for (const pt of points.filter((p) => !order.includes(p)))
      visit([...order, pt], setPart(parts, nextPart(b, parts), pt, true))
  }
  visit([], {})
  const base = sortParts({ M: points[1], B: points[2], V: points[3] })
  const top = setPart(base, 'V', points[0], true)
  assert.equal(top.M, points[0])
  assert.equal(top.V, points[2])
  assert.equal(setPart(base, 'V', points[3], true).V, points[3])
  assert.equal(setPart(base, 'V', points[0], false).V, points[0])
  assert.equal(automaticParts({ ...b, partOrder: ['V', 'M', 'B', 'B2'] }), false)
  assert.equal(sortParts({ M: points[0], B: points[2], B2: points[3], V: points[1] }).V, points[3])
})
