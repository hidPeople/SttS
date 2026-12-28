import { plain, fancy, cries, line, page, point } from './model.mjs'
import { items, paintFrame } from './render.mjs'
import { surface } from './art/reactionDecor.mjs'

// A group suggests a use, never a change of speaker or line kind.
export const designs = {
  frame: {
    label: '吹き出し',
    names: { ...plain, ...fancy },
    groups: [
      ['日常会話', '短い返事や自然なやり取り', ['oval', 'circle', 'sketch', 'cloud']],
      ['心の声', '独り言や回想、不安な気持ち', ['puff', 'haze', 'dark', 'bleed']],
      [
        '説明・場面転換',
        'ナレーションや注記、場所・時刻の表示',
        ['box', 'rounded', 'doubleBox', 'memo', 'bare'],
      ],
      ['驚き・叫び', '急な大声や強調したい一言', ['flash', 'zig', 'rupture', 'burst']],
      ['好意・ときめき', '甘い言葉や照れ、軽いからかい', ['milk', 'heart', 'wing', 'honey', 'avalanche']],
      ['疲労・弱り', '途切れる声や息切れ、消え入りそうな言葉', ['pant', 'dizzy', 'pulse', 'gasp']],
      ['感情の高まり', '気持ちがあふれる場面や余韻', ['splash', 'breach', 'overload', 'nectar']],
    ],
  },
  outline: {
    label: '輪郭',
    names: cries,
    groups: [
      ['叫び系', '鋭い驚き、緊張や勢いのある声', ['sharp', 'twitch', 'double']],
      ['ふにゃ系', '気の抜けた声、ためらいや脱力感', ['loose', 'waist', 'lean']],
    ],
  },
}

export function designChange(key, value, individual) {
  return individual ? { [key]: value, auto: false } : { [key]: value }
}

function sample(properties) {
  return { ...line('', 'speech', false), seed: 12, ...properties, fixed: true, auto: false, text: 'あのね' }
}

// Placement writes coordinates to every unlocked line. Keep even neighbouring
// lines isolated when trying a design, and use the real page for wrap limits.
export function designPreview(book, target, changes, context) {
  let p,
    index = 0
  if (context) {
    const { source, lang } = context
    const lines = source.scripts[lang].map((l) => ({ ...l }))
    index = source.scripts[lang].indexOf(target)
    const l = Object.assign(lines[index], changes, { hidden: false })
    if (!l.text.trim() && !l.link?.trim()) l.text = 'あのね'
    p = { ...source, scripts: { preview: lines } }
  } else {
    const actor = book.people.includes(target)
    // Resetting a person's default must also remove it from style resolution.
    if (actor) book = { ...book, people: [{ ...target, ...changes }] }
    const properties = actor
      ? { actor: target.id }
      : { kind: target.kind || 'speech', frame: target.frame, outline: target.outline, ...changes }
    p = page('', '', 1500, 1000)
    p.scripts.preview = [sample(properties)]
  }
  return { p, item: items(book, p, 'preview')[index] }
}

// The layout box excludes tails, spikes and decorations. Measure their ink on
// a bounded transparent surface so even an asymmetric design fits the tile.
let scratch
export function drawDesign(canvas, { p, item }) {
  const out = canvas.getContext('2d')
  out.clearRect(0, 0, canvas.width, canvas.height)
  const { w, h, z, l } = item
  const width = w / z + 340,
    height = h / z + 340
  const scale = Math.min(canvas.width > 300 ? 2 : 1.5, 1152 / Math.max(width, height))
  const W = Math.ceil(width * scale),
    H = Math.ceil(height * scale)
  scratch ??= document.createElement('canvas')
  scratch.width = W
  scratch.height = H
  const ctx = scratch.getContext('2d', { willReadFrequently: true })
  const center = point(p, l)
  ctx.translate(W / 2, H / 2)
  ctx.scale(scale / z, scale / z)
  ctx.translate(-center.x, -center.y)
  paintFrame(ctx, p, item)
  const pixels = ctx.getImageData(0, 0, W, H).data
  let left = W,
    right = -1,
    top = H,
    bottom = -1
  for (let y = 0, i = 3; y < H; y++) {
    for (let x = 0; x < W; x++, i += 4) {
      if (!pixels[i]) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      bottom = y
    }
  }
  if (right < 0) return false
  const sw = right - left + 1,
    sh = bottom - top + 1
  const fit = Math.min(canvas.width / sw, canvas.height / sh) * 0.91
  const dw = sw * fit,
    dh = sh * fit
  out.imageSmoothingQuality = 'high'
  out.drawImage(scratch, left, top, sw, sh, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh)
  return true
}

// Neutral samples stay comparable even with a custom colour, invisible frame
// or overriding outline. Only one picker is open at a time.
const samples = new Map()
export function designSample(key, value) {
  const id = key + ':' + value
  if (!samples.has(id)) {
    const canvas = surface(280, 180).canvas
    drawDesign(canvas, designPreview({ people: [] }, {}, { [key]: value }))
    samples.set(id, canvas)
  }
  return samples.get(id)
}
