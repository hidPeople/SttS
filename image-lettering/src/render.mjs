import {
  units,
  effectRadius,
  point,
  resolved,
  clamp,
  fancy,
  cries,
  placement,
  focus,
  captionCorner,
  usableArea,
  hasWrapLimit,
} from './model.mjs'
import { shapes } from './art/defaults.mjs'
import { write, comicOutline, reactionCells } from './art/reactionComic.mjs'
import { reactionLayers, reactionPainter, styleIndex } from './art/reactionArt.mjs'
import { reactionGeometry } from './art/reactionShape.mjs'
import { random, surface } from './art/reactionDecor.mjs'

export function family(id) {
  return !id || ['sans-serif', 'serif', 'monospace'].includes(id)
    ? id || 'sans-serif'
    : '"font-' + id.replace('.', '-') + '",sans-serif'
}
const pi = Math.PI,
  tau = 2 * pi
let meter
function frameScale(s) {
  return !['box', 'doubleBox', 'rounded', 'bare'].includes(s.frame) || s.outline ? 1.21 : 1
}
function joinScale(vertical) {
  return vertical ? { x: 1.68, y: 0.34 } : { x: 0.48, y: 1.65 }
}
function textLimit(s, area) {
  const h = area.bottom - area.y,
    w = area.right - area.x
  const join = s.link.trim() ? joinScale(s.vertical) : { x: 0, y: 0 }
  const width = w / (1 + join.x / 2),
    height = h / (1 + join.y / 2)
  const available = s.frame === 'circle' ? Math.min(width, height) : s.vertical ? height : width
  const padding = s.vertical ? 36 + 2 * s.height : 44 + 2 * s.width
  const span = ((available * 20) / s.size - s.stroke) / frameScale(s) - padding
  const manual = hasWrapLimit(s) ? s.wrap * (s.vertical ? 20.7 : 20) : Infinity
  return Math.max(1, Math.min(span, manual))
}
function measure(s, area) {
  const vertical = s.vertical
  meter ??= surface(2, 2)
  const ctx = meter
  ctx.font = 'bold 20px ' + family(s.font)
  const limit = textLimit(s, area)
  const len = (t) =>
    vertical
      ? reactionCells(t, true) * 20.7
      : t.includes('゛')
        ? t.split('゛').reduce((n, run, i) => n + ctx.measureText(run).width + (i ? 10 : 0), 0)
        : ctx.measureText(t).width
  const fits = (t) => len(t) <= limit + 1e-6
  function wrap(value) {
    const rows = []
    for (const para of value.split(/\r\n?|\n/)) {
      if (!para || fits(para)) {
        rows.push(para || ' ')
        continue
      }
      // Preserve whole words when possible. Even an unbroken URL must fit.
      const glyphs = (t) => t.match(/[^\s゛]゛|./gu) || []
      const tokens = vertical
        ? glyphs(para)
        : (para.match(/[^\s゛]゛|[a-zA-Z0-9]+|./gu) || []).flatMap((t) =>
            t.length > 1 && !fits(t) ? glyphs(t) : [t],
          )
      let row = ''
      for (const token of tokens) {
        if (row && !fits(row + token)) {
          // Keep closing punctuation with its preceding glyph, without
          // letting the line extend beyond the measured area.
          const chars = glyphs(row)
          const prev = chars.at(-1)
          if (
            chars.length > 1 &&
            (/^[。？！、」）』!?.,]/.test(token) || /[「『（(]$/.test(prev)) &&
            fits(prev + token)
          ) {
            rows.push(chars.slice(0, -1).join(''))
            row = prev
          } else {
            rows.push(row)
            row = ''
          }
        }
        row += token
      }
      rows.push(row || ' ')
    }
    return rows
  }
  const parts = [wrap(s.text || ' ')]
  if (s.link.trim()) parts.push(wrap(s.link))
  const width = Math.max(1, ...parts.flat().map(len)),
    count = Math.max(...parts.map((r) => r.length))
  const f = fancy[s.frame] ? Math.min(1, 205 / width, (vertical ? 200 : 128) / (count * 26.4)) : 1
  const layout = parts.map((rows) => ({ rows, font: 20 * f, width: Math.max(1, ...rows.map(len)) * f }))
  return { layout, count, span: width * f, fontSize: 20 * f, small: f < 0.68 }
}
function settings(s) {
  return {
    ...shapes[s.frame]?.[s.outline ? 'cry' : s.kind],
    width: s.width,
    height: s.height,
    textX: s.offsetX,
    textY: s.offsetY,
    length: s.length,
    tip: s.tip,
    curve: s.curve,
    lobes: s.spikes,
    swell: s.swell,
    follow: s.follow,
    fill: s.fill,
    ink: s.ink,
    edge: s.edge || undefined,
    family: family(s.font),
    textTransparency: 100 - s.textAlpha,
    transparency: 100 - s.alpha,
    layout: s.layout,
  }
}
function styleInfo(p, l, s, corner) {
  const area = usableArea(p, corner)
  Object.assign(s, measure(s, area))
  s.follow = p.layout.follow
  s.noTail = s.tail === 'none' || !!s.outline || s.kind === 'caption' || s.kind === 'cry'
  const vertical = s.vertical,
    pair = s.layout.length > 1
  let z = s.size / 20
  let rx, ry
  let dx = 0,
    dy = 0
  if (fancy[s.frame]) {
    const g = reactionGeometry(
      styleIndex[s.frame],
      s.kind !== 'thought',
      s.count,
      s.fontSize,
      s.span,
      settings(s),
      {},
      { vertical, link: s.link.trim(), cry: s.outline },
    )
    rx = g.w
    ry = g.h
    dx = g.joinX
    dy = g.joinY
  } else {
    rx = Math.max(25, (vertical ? s.count * s.fontSize * 1.3 : s.span) / 2 + 22 + l.width)
    ry = Math.max(25, (vertical ? s.span : s.count * s.fontSize * 1.3) / 2 + 18 + l.height)
    rx *= frameScale(s)
    ry *= frameScale(s)
    if (s.frame === 'circle') rx = ry = Math.max(rx, ry)
    if (pair) {
      const join = joinScale(vertical)
      dx = (vertical ? -1 : 1) * rx * join.x
      dy = ry * join.y
    }
  }
  const outerWidth = 2 * rx + Math.abs(dx),
    outerHeight = 2 * ry + Math.abs(dy)
  if (!l.fixed) {
    const fit = Math.min(z, (area.right - area.x) / outerWidth, (area.bottom - area.y) / outerHeight)
    if (fit < z - 1e-6) s.small = true
    z = fit
  }
  const w = outerWidth * z,
    h = outerHeight * z
  return { l, style: s, w, h, z, rx, ry, dx, dy }
}
// Positions are derived from the final inputs. Preview, guides, saved pages and
// output use the same calculation. Colours/effects never change layer order.
const layouts = new WeakMap()
function prepare(project, p, lang, force = false) {
  const lines = p.scripts[lang]
  if (!lines?.length) return { list: [], alerts: new Map() }
  const key = () =>
    JSON.stringify([p.w, p.h, p.layout, p.actors, project.people, project.useRules && project.rules, lines])
  const cached = layouts.get(lines)
  if (!force && cached && cached.key === key() && cached.list.every((a, i) => a.l === lines[i])) return cached
  let caption = 0
  const list = lines.map((l) => {
    const s = resolved(project, l)
    const corner = captionCorner(p, s, caption)
    if (s.kind === 'caption' && !s.hidden) caption++
    return styleInfo(p, l, s, corner)
  })
  const alerts = placement(p, list, true)
  const state = { list, alerts, key: key() }
  layouts.set(lines, state)
  return state
}
export function updateBookLayout(project) {
  for (const p of project.pages) for (const lang of Object.keys(p.scripts)) prepare(project, p, lang)
}
export function items(project, p, lang) {
  return prepare(project, p, lang).list
}
export function inspect(project, p, lang, move = false) {
  const { list, alerts } = prepare(project, p, lang, move)
  const notes = []
  for (const a of list)
    if (!a.l.hidden) {
      const why = [...(alerts.get(a.l.id) || [])]
      if (a.l.actor && a.style.kind !== 'caption' && !p.actors[a.l.actor]) why.push('話者が登場人物に未登録')
      if (a.style.small) why.push('長文で文字縮小')
      if (why.length) notes.push(list.indexOf(a) + 1 + '行目 ' + [...new Set(why)].join('・'))
    }
  if (p.mosaic.on && p.mosaic.auto && (!Object.keys(p.actors).length || Object.values(p.actors).some((a) => !a.V)))
    notes.push('自動モザイクのV未指定')
  return { list, notes }
}

function shape(s, a, b, k) {
  const rng = random(s.seed + k * 557),
    id = Object.keys(cries).indexOf(s.outline)
  if (id >= 0) return comicOutline([0, 1, 2, 3, 5, 4][id], a, b, s.seed + k, s.vertical)
  const p = new Path2D()
  if (['box', 'doubleBox', 'rounded'].includes(s.frame))
    p.roundRect(-a, -b, a * 2, b * 2, s.frame === 'rounded' ? Math.min(a, b) * 0.45 : 0)
  else if (['flash', 'puff', 'zig', 'sketch'].includes(s.frame)) {
    const n = s.spikes * (s.frame === 'flash' ? 4 : 1),
      step = tau / n
    for (let i = 0; i < n; i++) {
      const t = step * i,
        x = t + step / 2,
        end = t + step
      if (!i) p.moveTo(a, 0)
      const h = s.swell * (0.68 + rng() * 0.7)
      if (s.frame === 'puff' || s.frame === 'sketch')
        p.quadraticCurveTo(
          (a + h * 2) * Math.cos(x),
          (b + h * 2) * Math.sin(x),
          a * Math.cos(end),
          b * Math.sin(end),
        )
      else {
        p.lineTo((a + h * 1.8) * Math.cos(x), (b + h * 1.8) * Math.sin(x))
        p.lineTo(a * Math.cos(end), b * Math.sin(end))
      }
    }
    p.closePath()
  } else p.ellipse(0, 0, a, b, 0, 0, tau)
  return p
}
function aim(p, item) {
  const { l, z, style: s } = item,
    pos = point(p, l),
    mouth = p.actors[l.actor]?.M
  const d = mouth ? point(p, mouth) : null
  const right = s.tail === 'right' || (s.tail === 'auto' && d && d.x > pos.x)
  return {
    right: !!right,
    hidden: s.noTail,
    x: d ? (d.x - pos.x) / z : right ? 400 : -400,
    y: d ? (d.y - pos.y) / z : s.tip,
    follow: d && s.tail === 'auto' ? p.layout.follow : 0,
  }
}
// Compose all outlines before filling. This erases interior seams of overlapping lobes.
function simple(ctx, item, at) {
  const { style: s, rx, ry, dx, dy } = item,
    edge = s.edge || '#282332',
    dir = at.right ? 1 : -1
  const parts = s.layout.map((row, k) => ({
    row,
    x: (k - 0.5) * dx,
    y: (k - 0.5) * dy,
    path: shape(s, rx, ry, k),
  }))
  const shell = new Path2D()
  for (const part of parts) shell.addPath(part.path, new DOMMatrix().translate(part.x, part.y))
  const anchor = parts.length > 1 && s.vertical !== at.right ? parts[1] : parts[0]
  const x = anchor.x + dir * rx,
    y = anchor.y
  const tip =
    s.tip + ((clamp((at.y - y) / Math.max(1, dir * (at.x - x)), -1.8, 1.8) * s.length - s.tip) * at.follow) / 100
  const tail = new Path2D()
  if (!at.hidden && s.kind === 'speech') {
    tail.moveTo(x - dir * rx * 0.5, y - 10)
    tail.quadraticCurveTo(x, y - 10 + s.curve, x + dir * s.length, y + tip)
    tail.quadraticCurveTo(x, y + 11 + s.curve, x - dir * rx * 0.5, y + 11)
    tail.closePath()
  } else if (!at.hidden && s.kind === 'thought') {
    for (const q of [0.46, 1]) {
      const r = q === 1 ? 5.5 : 9.5
      tail.moveTo(x + dir * q * s.length * 1.65 + r, y + q * tip * 1.65)
      tail.arc(x + dir * q * s.length * 1.65, y + q * tip * 1.65, r, 0, tau)
    }
  }
  if (s.frame !== 'bare') {
    ctx.save()
    ctx.strokeStyle = edge
    ctx.fillStyle = s.fill
    ctx.lineJoin = 'round'
    ctx.lineWidth = s.stroke * 2
    if (s.frame === 'haze') {
      ctx.lineCap = 'round'
      ctx.setLineDash([1, 8])
    }
    if (s.frame === 'doubleBox') {
      ctx.save()
      ctx.scale(1 + 6 / rx, 1 + 6 / ry)
      ctx.lineWidth = s.stroke
      ctx.stroke(shell)
      ctx.restore()
    }
    if (s.frame === 'dark') {
      const rng = random(s.seed)
      for (let i = 0; i < 10; i++) {
        ctx.save()
        ctx.rotate((rng() - 0.5) * 0.14)
        ctx.scale(1 + rng() * 0.1, 1 + rng() * 0.12)
        ctx.lineWidth = 0.7 + rng() * 2
        ctx.globalAlpha = 0.28 + rng() * 0.6
        ctx.stroke(shell)
        ctx.restore()
      }
    }
    if (s.stroke) {
      ctx.stroke(shell)
      ctx.stroke(tail)
    }
    ctx.fill(shell)
    ctx.fill(tail)
    ctx.restore()
  }
}
const buffers = new Map()
export function paintFrame(ctx, p, item) {
  const { l, style: s, w, h, z, dx, dy } = item,
    center = point(p, l),
    at = aim(p, item)
  if (l.hidden || (!l.text.trim() && !s.link.trim())) return
  ctx.save()
  ctx.translate(center.x, center.y)
  ctx.scale(z, z)
  if (fancy[s.frame]) {
    const density = clamp(Math.ceil(ctx.getTransform().a), 1, 4)
    if (!buffers.has(density)) buffers.set(density, reactionLayers(density))
    const cfg = settings(s)
    cfg.follow = at.follow
    ctx.translate(-320, -240)
    const painter = reactionPainter(
      ctx,
      [],
      s.frame,
      s.kind !== 'thought',
      s.text,
      20,
      1,
      640,
      buffers.get(density),
      cfg,
      undefined,
      { thoughtLength: clamp((s.length * 100) / 34, 50, 150) },
      s.seed,
      { vertical: s.vertical, cry: s.outline || undefined, link: s.link.trim(), aim: at },
    )
    painter.draw(painter.duration + 200)
  } else {
    if (s.alpha === 100) simple(ctx, item, at)
    else if (s.alpha > 0) {
      const W = Math.ceil(w / z + 340),
        H = Math.ceil(h / z + 340)
      const k = Math.min(2, 4096 / Math.max(W, H)),
        layer = surface(Math.ceil(W * k), Math.ceil(H * k))
      layer.scale(k, k)
      layer.translate(W / 2, H / 2)
      simple(layer, item, at)
      ctx.globalAlpha = s.alpha / 100
      ctx.drawImage(layer.canvas, -W / 2, -H / 2, W, H)
    }
    ctx.globalAlpha = s.textAlpha / 100
    s.layout.forEach(({ rows, font }, k) => {
      ctx.save()
      ctx.translate((k - 0.5) * dx + s.offsetX, (k - 0.5) * dy + s.offsetY)
      write(ctx, rows, font, s.ink, s.vertical, family(s.font))
      ctx.restore()
    })
  }
  ctx.restore()
}
export function drawText(ctx, project, p, lang) {
  const { k } = units(p)
  ctx.save()
  ctx.scale(1 / k, 1 / k)
  for (const item of items(project, p, lang)) paintFrame(ctx, p, item)
  ctx.restore()
}

// The image layer is independent of all type and caption layers.
export function drawBase(ctx, img, p) {
  const { width: w, height: h } = ctx.canvas
  const t = Math.min(w, h),
    f = p.fx,
    o = focus(p),
    x = o.x * w,
    y = o.y * h
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
  const angle = (f.angle * pi) / 180,
    dx = Math.cos(angle),
    dy = Math.sin(angle)
  if (f.blur || f.direction || f.split) {
    const src = surface(w, h)
    src.drawImage(ctx.canvas, 0, 0)
    const outer = t * 0.8,
      inner = effectRadius(t, f.inner)
    function fadeFromFocus(layer) {
      const mask = layer.createRadialGradient(x, y, inner, x, y, outer)
      mask.addColorStop(0, 'transparent')
      mask.addColorStop(1, 'black')
      layer.globalCompositeOperation = 'destination-in'
      layer.fillStyle = mask
      layer.fillRect(0, 0, w, h)
      ctx.drawImage(layer.canvas, 0, 0)
    }
    if (f.blur) {
      const layer = surface(w, h),
        amount = (t * f.blur) / 1000
      layer.filter = 'blur(' + amount + 'px)'
      layer.drawImage(src.canvas, -amount * 2, -amount * 2, w + 4 * amount, h + 4 * amount)
      fadeFromFocus(layer)
      src.drawImage(ctx.canvas, 0, 0)
    }
    if (f.direction) {
      const target = f.directionFalloff ? surface(w, h) : ctx
      if (target !== ctx) target.drawImage(src.canvas, 0, 0)
      target.save()
      for (let i = 1; i <= 16; i++) {
        const d = ((i - 8.5) * t * f.direction) / 15000
        target.globalAlpha = 1 / (i + 1)
        target.drawImage(src.canvas, d * dx, d * dy)
      }
      target.restore()
      if (target !== ctx) fadeFromFocus(target)
    }
    if (f.split) {
      const pixels = ctx.getImageData(0, 0, w, h),
        original = pixels.data.slice(),
        gap = Math.ceil((t * f.split) / 1000)
      const scale = gap / (outer - inner)
      for (let j = 0; j < h; j++) {
        const yy = (j + 0.5 - y) ** 2
        for (let i = 0; i < w; i++) {
          const k = 4 * (j * w + i)
          if (f.splitFalloff) {
            const r2 = yy + (i + 0.5 - x) ** 2
            if (r2 <= inner * inner) continue
            if (r2 < outer * outer) {
              // Interpolate fractional offsets to avoid rings in the gradient.
              const shift = (Math.sqrt(r2) - inner) * scale,
                n = Math.floor(shift),
                fraction = shift - n
              const r = k - 4 * Math.min(i, n),
                b = k + 2 + 4 * Math.min(w - i - 1, n)
              pixels.data[k] = i > n ? original[r] + fraction * (original[r - 4] - original[r]) : original[r]
              pixels.data[k + 2] =
                w - i - 1 > n ? original[b] + fraction * (original[b + 4] - original[b]) : original[b]
              continue
            }
          }
          pixels.data[k] = original[k - 4 * Math.min(i, gap)]
          pixels.data[k + 2] = original[k + 2 + 4 * Math.min(w - i - 1, gap)]
        }
      }
      ctx.putImageData(pixels, 0, 0)
    }
  }
  if (f.radial || f.speed) {
    const rng = random(p.seed)
    ctx.save()
    ctx.fillStyle = f.color || '#211a2c'
    const r = Math.hypot(w, h)
    for (let i = 0; i < f.radial + f.speed; i++) {
      const radial = i < f.radial,
        phi = radial ? rng() * tau : angle
      const a = radial ? x : rng() * w,
        b = radial ? y : rng() * h
      const start = radial ? t * (f.inner / 100 + rng() * 0.4) : 0
      const end = radial ? r : t * (0.06 + rng() * 0.44)
      ctx.save()
      ctx.translate(a, b)
      ctx.rotate(phi)
      ctx.globalAlpha = 0.18 + rng() * 0.62
      ctx.beginPath()
      ctx.moveTo(start, 0)
      ctx.lineTo(end, 0)
      ctx.lineTo(radial ? end : end * 0.8, t * (0.0005 + rng() * (radial ? 0.012 : 0.003)))
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  const m = p.mosaic
  if (!m.on) return
  const masks = m.auto
    ? Object.values(p.actors)
        .filter((a) => a.V)
        .map((a) => ({ kind: 'circle', ...a.V }))
    : []
  masks.push(...p.masks)
  if (!masks.length) return
  const path = new Path2D(),
    margin = (m.grow * t) / 100
  for (const a of masks) {
    if (a.kind === 'circle') {
      const rad = (t * m.radius) / 100 + margin
      path.moveTo(a.x * w + rad, a.y * h)
      path.arc(a.x * w, a.y * h, rad, 0, tau)
    } else if (a.kind === 'rect')
      path.rect(a.x * w - margin, a.y * h - margin, a.w * w + margin * 2, a.h * h + margin * 2)
    else {
      const sub = new Path2D()
      a.points.forEach((v, i) => sub[i ? 'lineTo' : 'moveTo'](v.x * w, v.y * h))
      sub.closePath()
      // Use a separate mask for each selection so overlapping paths never cancel.
      const mask = surface(w, h)
      mask.fill(sub)
      if (margin) {
        mask.lineWidth = margin * 2
        mask.lineJoin = 'round'
        mask.stroke(sub)
      }
      mosaic(ctx, m, t, w, h, mask)
    }
  }
  if (masks.some((a) => a.kind !== 'pen')) mosaic(ctx, m, t, w, h, null, path)
}
function mosaic(ctx, m, t, w, h, mask, path) {
  const block = Math.max(2, (t * m.pixel) / 100),
    small = surface(Math.max(1, Math.ceil(w / block)), Math.max(1, Math.ceil(h / block)))
  small.imageSmoothingQuality = 'high'
  small.drawImage(ctx.canvas, 0, 0, small.canvas.width, small.canvas.height)
  ctx.save()
  if (mask) {
    mask.globalCompositeOperation = 'source-in'
    mask.imageSmoothingEnabled = false
    mask.drawImage(small.canvas, 0, 0, w, h)
    ctx.drawImage(mask.canvas, 0, 0)
  } else {
    ctx.clip(path)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(small.canvas, 0, 0, w, h)
  }
  ctx.restore()
}
export function compose(base, project, p, lang, lettered = true) {
  const out = surface(p.w, p.h)
  out.drawImage(base, 0, 0)
  if (lettered) drawText(out, project, p, lang)
  return out.canvas
}
