import test from 'node:test'
import assert from 'node:assert/strict'
import { project, page, line } from '../src/model.mjs'
import { applyScript, planScript, script, writingGuide } from '../src/transfer.mjs'
function setup() {
  const b = project('作品')
  b.pages = ['1.png', '2.png', '3.png'].map((name) => page(name, name, 1600, 1200))
  return b
}
const lang = '日本語'
test('plain per-image text and multiple lines stage independently and commit together', () => {
  const b = setup()
  const before = structuredClone(b)
  const plan = planScript(b, ['一枚目', ['改行\nしても一文', '別の枠'], []], lang)
  assert.deepEqual(b, before)
  assert.deepEqual(plan.warnings, [])
  assert.equal(plan.added, 3)
  assert.equal(plan.pages[0].page.scripts[lang][0].actor, '')
  assert.equal(plan.pages[0].page.scripts[lang][0].vertical, true)
  applyScript(plan)
  assert.equal(b.pages[1].scripts[lang].length, 2)
  assert.equal(b.pages[1].scripts[lang][0].text, '改行\nしても一文')
  assert.deepEqual(b.pages[2], before.pages[2])
})
test('short and long imports warn, preserve unmentioned text and do not create images', () => {
  const b = setup()
  const p = b.pages[0]
  const old = {
    ...line(b.people[1].id),
    text: 'before',
    link: 'linked',
    fixed: true,
    x: 0.42,
    frame: 'heart',
    auto: false,
  }
  p.scripts[lang] = [old, { ...line(), text: 'untouched' }]
  const plan = planScript(b, ['after'], lang)
  assert.match(plan.warnings.join(' '), /3枚、JSONは1枚/)
  assert.match(plan.warnings.join(' '), /既存2文/)
  applyScript(plan)
  assert.deepEqual(p.scripts[lang][0], { ...old, text: 'after' })
  assert.equal(p.scripts[lang][1].text, 'untouched')
  const extra = planScript(b, ['1', '2', '3', '4'], lang)
  assert.match(extra.warnings.join(' '), /末尾の1枚/)
  applyScript(extra)
  assert.equal(b.pages.length, 3)
})
test('image ID and line ID are optional independently and order can change', () => {
  const b = setup()
  const p = b.pages[2],
    a = line(),
    c = line()
  p.scripts[lang] = [a, c]
  const plan = planScript(
    b,
    {
      images: [
        { id: p.id, lines: [{ id: c.id, text: 'second' }, { id: a.id, text: 'first' }, 'third'] },
        { text: 'page two' },
        { id: b.pages[0].id, lines: ['one'] },
      ],
    },
    lang,
  )
  applyScript(plan)
  assert.deepEqual(
    p.scripts[lang].map((x) => x.text),
    ['first', 'second', 'third'],
  )
  assert.equal(b.pages[0].scripts[lang][0].text, 'one')
  assert.equal(b.pages[1].scripts[lang][0].text, 'page two')
  applyScript(planScript(b, [[], [], [{ id: a.id, text: 'new' }]], lang))
  assert.equal(p.scripts[lang][0].text, 'new')
  const patch = script(b, lang)
  b.pages.reverse()
  applyScript(planScript(b, patch, lang))
  assert.equal(b.pages[0].scripts[lang][0].text, 'new')
})
test('guide and template reflect cast, assigned roles and page order; no text leaves in the guide', () => {
  const b = setup()
  const a = b.people[0]
  a.name = 'ユキ'
  b.pages[0].actors[a.id] = { M: { x: 0.5, y: 0.2 } }
  b.pages[0].scripts[lang] = [{ ...line(a.id), text: '未公開原稿' }]
  const guide = writingGuide(b, lang)
  for (const t of [a.id, 'ユキ', b.pages[0].id, b.pages[0].scripts[lang][0].id]) assert.ok(guide.includes(t))
  assert.ok(!guide.includes('未公開原稿'))
  const t = script(b, lang, true)
  assert.deepEqual(t.images[0].lines, [])
  t.images[1].lines = [
    { text: 'Hello', speaker: 'ユキ', kind: 'thought', link: 'there' },
    { text: 'Today', kind: 'caption' },
  ]
  const plan = planScript(b, t, lang)
  assert.deepEqual(b.pages[1].actors, {})
  applyScript(plan)
  const [l, n] = b.pages[1].scripts[lang]
  assert.equal(l.actor, a.id)
  assert.equal(l.link, 'there')
  assert.equal(n.vertical, false)
  assert.deepEqual(b.pages[1].actors[a.id], {})
  const out = script(b, lang)
  a.name = '雪'
  applyScript(planScript(b, out, lang))
  assert.equal(b.pages[1].scripts[lang][0].actor, a.id)
})
test('unknown IDs, duplicate targets, malformed entries and ambiguous names never partially update', () => {
  const b = setup(),
    p = b.pages[1]
  const l = line()
  p.scripts[lang] = [l]
  b.people[0].name = b.people[1].name
  const before = structuredClone(b)
  for (const data of [
    ['value', { id: 'unknown', lines: ['no'] }],
    ['value', [{ id: 'unknown', text: 'bad' }]],
    [{ id: p.id, lines: ['a'] }, 'b'],
    [
      'a',
      [
        { id: l.id, text: 'b' },
        { id: l.id, text: 'c' },
      ],
    ],
    ['value', [{ speaker: b.people[1].name, text: 'unknown' }]],
    ['value', [{ speakerId: 'unknown', text: 'bad' }]],
    ['value', [{ kind: 'toString', text: 'bad' }]],
    ['value', [{ link: 7, text: 'bad' }]],
    ['value', null],
    { images: ['wrong project'], project: 'other' },
  ]) {
    assert.throws(() => planScript(b, data, lang))
    assert.deepEqual(b, before)
  }
})
