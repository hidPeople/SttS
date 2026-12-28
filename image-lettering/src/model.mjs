import { enclosingEllipse } from './art/ellipse.mjs'
export const uid = () => crypto.randomUUID()
export const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
export const plain = {
  oval: '楕円',
  circle: '正円',
  box: '長方形',
  rounded: '角丸',
  doubleBox: '二重枠',
  bare: '文字のみ',
  puff: 'ぽわぽわ',
  sketch: '手描き',
  dark: '暗い思考',
  flash: 'ウニフラッシュ',
  zig: 'ギザギザ',
  haze: '点線の思考',
}
export const fancy = {
  cloud: '白墨のわた雲',
  wing: '小悪魔の羽',
  milk: 'いちごミルク',
  heart: 'とろけるハート',
  honey: '蜜のゲージ',
  memo: 'ちぎり紙のメモ',
  pant: '息も絶え絶え',
  dizzy: '立ちくらみ',
  pulse: '最後の鼓動',
  splash: '紅蜜のしぶき',
  avalanche: 'ハート雪崩',
  breach: '蜜の決壊',
  overload: '感覚の飽和',
  rupture: '裂ける脈拍',
  bleed: '滲む思考',
  nectar: 'とろける雫',
  burst: '恋の破裂音',
  gasp: 'かすれた息',
}
export const cries = {
  sharp: '鋭角',
  twitch: 'ひきつり',
  double: '二重の角',
  loose: '緩み',
  waist: 'くびれ',
  lean: '片寄り',
}
export const kinds = { speech: '台詞', thought: '思考', caption: 'ナレーション', cry: '叫び・声' }
export const presets = { story: '読み順優先', comic: 'ナレーション対角・口元優先', edge: '左右の余白優先' }
export const partNames = ['M', 'B', 'B2', 'V']
export const partLabel = (id) => (id === 'B' ? 'B1' : id)
// Existing projects with a hand-picked sequence keep that sequence.
export const automaticParts = (book) => book.autoParts ?? !book.partOrder
export function nextPart(book, parts = {}) {
  const order = automaticParts(book) ? ['M', 'B', 'V', 'B2'] : book.partOrder || partNames
  return order.find((k) => !parts[k] && (!book.singleB || k !== 'B2'))
}
export function sortParts(parts) {
  const sorted = partNames
    .map((k) => parts[k])
    .filter(Boolean)
    .sort((a, b) => a.y - b.y || a.x - b.x)
  const keys = sorted.length === 3 ? ['M', 'B', 'V'] : partNames
  return Object.fromEntries(sorted.map((p, i) => [keys[i], p]))
}
// Always use the point set captured on pointer-down. A dragged point can
// cross its neighbours several times without overwriting them.
export function setPart(start, key, pt, auto) {
  const points = { ...start, [key]: pt }
  return auto ? sortParts(points) : points
}
export const effectRadius = (shortSide, inner) => (shortSide * 0.8 * inner) / 100
export const person = (name, i) => ({
  id: uid(),
  name,
  color: ['#e9809c', '#64baaa', '#ae8dec', '#679ae2', '#ecaa6f'][i % 5],
  font: '',
  frame: '',
  ink: '',
  fill: '',
})
export function project(name) {
  return {
    id: uid(),
    version: 1,
    revision: 0,
    name,
    pages: [],
    fonts: [],
    people: ['ヒロイン1', 'ヒロイン2', 'ヒロイン3', '男1', '男2'].map(person),
    languages: ['日本語'],
    rules: [
      { match: '！|!', frame: 'zig', kind: 'cry', outline: 'sharp' },
      { match: '…', frame: 'puff', kind: 'thought', outline: '' },
    ],
    useRules: false,
    templates: [],
  }
}
export function page(name, key, w, h) {
  return {
    id: uid(),
    name,
    key,
    w,
    h,
    actors: {},
    main: '',
    scripts: {},
    masks: [],
    seed: Math.floor(Math.random() * 99999),
    fx: {
      blur: 0,
      radial: 0,
      speed: 0,
      direction: 0,
      directionFalloff: false,
      angle: 0,
      split: 0,
      splitFalloff: false,
      inner: 28,
      focus: null,
    },
    mosaic: { on: true, auto: false, radius: 6, grow: 0, pixel: 1.4 },
    layout: {
      preset: 'comic',
      rtl: false,
      left: 4,
      right: 4,
      top: 5,
      bottom: 5,
      guard: true,
      face: 9,
      body: 100,
      split: true,
      follow: 100,
      avoid: 8,
    },
  }
}
export function line(actor = '', kind = 'speech', vertical = true) {
  return {
    id: uid(),
    actor,
    kind,
    text: '',
    link: '',
    frame: '',
    outline: '',
    vertical,
    hidden: false,
    fixed: false,
    seed: Math.floor(Math.random() * 99999),
    size: 26,
    wrap: 10,
    manualWrap: false,
    alpha: 100,
    textAlpha: 100,
    edge: '',
    fill: '',
    ink: '',
    font: '',
    stroke: 2.5,
    width: 0,
    height: 0,
    tip: 10,
    length: 34,
    tail: 'auto',
    curve: 0,
    spikes: 14,
    swell: 12,
    offsetX: 0,
    offsetY: 0,
    x: 0.7,
    y: 0.35,
    auto: true,
  }
}
export function resolved(project, l) {
  const actor = project.people.find((a) => a.id === l.actor)
  const r =
    project.useRules &&
    l.auto &&
    project.rules.find((r) => r.match.split('|').some((t) => t && (l.text.includes(t) || l.link?.includes(t))))
  const kind = r?.kind || l.kind
  const frame =
    r?.frame ||
    l.frame ||
    (kind === 'caption' ? 'box' : actor?.frame) ||
    (kind === 'thought' ? 'puff' : kind === 'cry' ? 'zig' : 'oval')
  const dark = ['dark', 'wing', 'honey', 'dizzy', 'pulse', 'breach', 'overload', 'rupture', 'nectar'].includes(
    frame,
  )
  return {
    ...l,
    kind,
    frame,
    outline: r?.outline || l.outline,
    font: l.font || actor?.font || 'sans-serif',
    fill: l.fill || actor?.fill || (!fancy[frame] ? (dark ? '#302b3d' : '#fffefa') : undefined),
    ink: l.ink || actor?.ink || (!fancy[frame] ? (dark ? '#ffffff' : '#282332') : undefined),
    rule: r?.match,
  }
}
export const units = (p) => {
  const k = 1500 / Math.max(p.w, p.h)
  return { W: p.w * k, H: p.h * k, k }
}
export function point(p, t) {
  const { W, H } = units(p)
  return { x: t.x * W, y: t.y * H }
}
export function focus(p) {
  const a = p.actors[p.main] || Object.values(p.actors)[0] || {}
  return p.fx.focus || a.B || a.B2 || a.M || a.V || { x: 0.5, y: 0.5 }
}
export function protection(p) {
  const { W, H } = units(p),
    s = p.layout,
    ellipses = []
  if (!s.guard) return []
  const circle = (x, y, rx, ry = rx) => ellipses.push({ x, y, rx, ry, angle: 0, cos: 1, sin: 0 })
  const cast = Object.values(p.actors)
  if (!cast.length && s.body) circle(W / 2, H / 2, (W * 0.19 * s.body) / 100, (H * 0.44 * s.body) / 100)
  for (const a of cast) {
    const [m, b, c, v] = partNames.map((id) => a[id] && point(p, a[id]))
    if (m && s.face) circle(m.x, m.y, (Math.min(W, H) * s.face) / 100)
    if (!s.body) continue
    const scale = s.body / 100
    if (!b && !c && !v) {
      if (m) circle(m.x, (H + m.y) / 2, Math.min(W * 0.2, H * 0.22) * scale, Math.max(24, (H - m.y) / 2) * scale)
      else circle(W / 2, H / 2, W * 0.19 * scale, H * 0.44 * scale)
      continue
    }
    const upper = m || { x: (b || c || v).x, y: 0 },
      lower = v || { x: (b || c || m).x, y: H }
    const dx = upper.x - lower.x,
      dy = upper.y - lower.y,
      dist = Math.hypot(dx, dy)
    const center = b || c || { x: (upper.x + lower.x) / 2, y: (upper.y + lower.y) / 2 }
    const breadth = clamp(dist * 0.27, Math.min(W, H) * 0.08, Math.min(W, H) * 0.24)
    const shoulders =
      b && c
        ? [b, c]
        : [-1, 1].map((sign) => ({
            x: center.x + sign * breadth * (dist ? dy / dist : 1),
            y: center.y - sign * breadth * (dist ? dx / dist : 0),
          }))
    for (const pts of s.split
      ? [
          [upper, ...shoulders],
          [...shoulders, lower],
        ]
      : [[upper, ...shoulders, lower]]) {
      const e = enclosingEllipse(pts)
      e.rx = (e.rx + 12) * scale
      e.ry = (e.ry + 12) * scale
      ellipses.push(e)
    }
  }
  return ellipses
}
// Project an oriented ellipse and an axis-aligned frame onto separating axes.
function hit(b, e) {
  const x = b.x - e.x,
    y = b.y - e.y
  for (const [u, v] of [
    [1, 0],
    [0, 1],
    [e.cos, e.sin],
    [-e.sin, e.cos],
  ]) {
    const d = Math.abs(x * u + y * v) - (Math.abs(u) * b.w) / 2 - (Math.abs(v) * b.h) / 2
    if (d >= Math.hypot((u * e.cos + v * e.sin) * e.rx, (u * e.sin - v * e.cos) * e.ry)) return false
  }
  return true
}
export function bounds(p) {
  const { W, H } = units(p),
    s = p.layout
  return {
    x: (W * s.left) / 100,
    y: (H * s.top) / 100,
    right: W * (1 - s.right / 100),
    bottom: H * (1 - s.bottom / 100),
  }
}
// Earlier projects used 10 as the implicit line length. Preserve edited limits.
export function hasWrapLimit(l) {
  return l.manualWrap ?? (l.wrap != null && l.wrap !== 10)
}
export function captionCorner(p, style, index) {
  if (style.kind !== 'caption' || p.layout.preset !== 'comic') return null
  return index % 2 ? 'lowerLeft' : 'upperRight'
}
// Reserve the same space on the far side as on the anchored side, even
// with asymmetric margins. This also bounds wrapping before placement.
export function usableArea(p, corner) {
  const zone = bounds(p),
    { W, H } = units(p)
  if (corner === 'upperRight') {
    zone.bottom = Math.min(zone.bottom, H - zone.y)
    zone.x = Math.max(zone.x, W - zone.right)
  } else if (corner === 'lowerLeft') {
    zone.y = Math.max(zone.y, H - zone.bottom)
    zone.right = Math.min(zone.right, W - zone.x)
  }
  return zone
}
export function placement(p, items, move = true) {
  const s = p.layout,
    zone = bounds(p),
    guards = protection(p),
    { W, H } = units(p),
    warnings = new Map()
  const note = (b, t) => warnings.set(b.id, [...(warnings.get(b.id) || []), t])
  const boxes = items
    .filter((i) => !i.l.hidden)
    .map(({ l, w, h, style }) => ({ ...point(p, l), id: l.id, l, w, h, style }))
  const locked = boxes.filter((b) => b.l.fixed),
    placed = [...locked]
  const overlap = (a, b) =>
    Math.max(0, (a.w + b.w) / 2 + s.avoid - Math.abs(a.x - b.x)) *
    Math.max(0, (a.h + b.h) / 2 + s.avoid - Math.abs(a.y - b.y))
  let prev,
    caption = 0
  // Place corner captions before free bubbles so dialogue can yield space.
  const ordered =
    s.preset === 'comic'
      ? [...boxes].sort((a, b) => Number(b.style.kind === 'caption') - Number(a.style.kind === 'caption'))
      : boxes
  for (const b of ordered) {
    const cap = b.style.kind === 'caption',
      idx = cap ? caption++ : 0
    if (b.l.fixed || !move) {
      if (!b.l.fixed) placed.push(b)
      prev = b
      continue
    }
    const mouth = p.actors[b.style.actor]?.M,
      origin = mouth ? point(p, mouth) : { x: W * 0.5, y: H * 0.35 }
    const corner = captionCorner(p, b.style, idx)
    const area = corner ? usableArea(p, corner) : zone
    const left = area.x + b.w / 2,
      right = area.right - b.w / 2,
      top = area.y + b.h / 2,
      bottom = area.bottom - b.h / 2
    // Score only legal locations. A collision must never flip a caption
    // to the opposite half of the page.
    const x0 = right < left ? W / 2 : corner === 'upperRight' ? Math.max(W / 2, left) : left,
      x1 = Math.max(x0, corner === 'lowerLeft' ? Math.min(W / 2, right) : right),
      y0 = bottom < top ? H / 2 : corner === 'lowerLeft' ? Math.max(H / 2, top) : top,
      y1 = Math.max(y0, corner === 'upperRight' ? Math.min(H / 2, bottom) : bottom)
    let best = Infinity,
      winner
    const target = corner ? (corner === 'lowerLeft' ? { x: x0, y: y1 } : { x: x1, y: y0 }) : null
    function tryAt(x, y) {
      x = clamp(x, x0, x1)
      y = clamp(y, y0, y1)
      const test = { x, y, w: b.w, h: b.h }
      let score = 0
      for (const other of placed) {
        const area = overlap(test, other)
        if (area) score += 1e6 + area * 10
      }
      for (const e of guards) if (hit(test, e)) score += 1e5
      if (target) score += Math.hypot(target.x - x, target.y - y) * 10
      else {
        const rank = (s.rtl ? W - x : x) / W
        if (
          prev &&
          prev.style.kind !== 'caption' &&
          (y < prev.y - 0.25 * b.h || (Math.abs(y - prev.y) < b.h * 0.25 && (s.rtl ? x > prev.x : x < prev.x)))
        )
          score += 5000
        score += (y / H) * 550 + rank * 300
        if (s.preset === 'comic' && mouth)
          score += Math.hypot(x - origin.x, y - origin.y) * 1.8 + (x < origin.x ? 950 : 0)
        if (s.preset === 'edge') score += Math.min(x, W - x) * 3
      }
      if (score < best) {
        best = score
        winner = { x, y }
      }
    }
    if (target) tryAt(target.x, target.y)
    for (let j = 0; j <= 26; j++)
      for (let i = 0; i <= 26; i++) tryAt(x0 + ((x1 - x0) * i) / 26, y0 + ((y1 - y0) * j) / 26)
    for (const other of placed)
      for (const dir of [-1, 1]) {
        tryAt(other.x + dir * ((other.w + b.w) / 2 + s.avoid), other.y)
        tryAt(other.x, other.y + dir * ((other.h + b.h) / 2 + s.avoid))
      }
    Object.assign(b, winner)
    Object.assign(b.l, { x: b.x / W, y: b.y / H })
    placed.push(b)
    prev = b
  }
  boxes.forEach((b, i) => {
    if (
      b.x - b.w / 2 < zone.x - 0.1 ||
      b.y - b.h / 2 < zone.y - 0.1 ||
      b.x + b.w / 2 > zone.right + 0.1 ||
      b.y + b.h / 2 > zone.bottom + 0.1
    )
      note(b, '配置枠外')
    if (guards.some((e) => hit(b, e))) note(b, '人物と重なり')
    if (!b.l.text.trim()) note(b, '本文なし')
    for (const a of boxes.slice(i + 1))
      if (overlap(a, b) > 0.1) {
        note(a, '枠が近接')
        note(b, '枠が近接')
      }
  })
  return warnings
}
export function filename(prefix, start, digits, index) {
  const name = prefix + String(start + index).padStart(digits, '0') + '.png'
  if (
    /[<>:"/\\|?*\x00-\x1f]/.test(name) ||
    /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name) ||
    name.length > 140
  )
    throw Error('ファイル名に使用できない文字・長さです。')
  return name
}
export function paragraphs(value) {
  return value
    .split(/\r?\n/)
    .filter((t) => t.trim())
    .map((t) => t.replace(/\\n/g, '\n'))
}
