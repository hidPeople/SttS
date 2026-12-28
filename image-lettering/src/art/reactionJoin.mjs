// Plan ornament positions once in local coordinates. Moving panels share an
// exterior outline, but keep their own timing, transform and text layer.
export function prepareJoin(geometry, outlines, images, delay, helpers) {
  const g = { ...geometry }
  const {
    surface,
    matte,
    paint,
    pen,
    spot,
    random,
    smooth,
    clamp,
    ease,
    TAU,
    onSurface,
    onRim,
    drawHearts,
    charms,
    pendant,
    edgeDistance,
    brokenHeart,
    milkStream,
    bead,
    pool,
    gaugeWaves,
    splash,
    dryTear,
    memoFibres,
    classicPalette,
    paper,
    spiral,
    horns,
    wingAnchors,
  } = helpers
  function pairedCap(w, h, k, rng) {
    const wide = k === 0
    const offsets = wide ? [-0.57, 0.09, 0.53] : [-0.36, 0.32]
    const lobes = offsets.map((u, j) => {
      const main = wide ? j === 1 : j === 0
      const x = w * (u + 0.08 * (rng() - 0.5)),
        radius = Math.min(w * 0.14, (main ? 7 : 4) + rng() * 1.8)
      return {
        x,
        radius,
        len: (main ? (wide ? 10 : 14) : 3) + rng() * 3.5,
        delay: 140 + rng() * 165 + j * (wide ? 135 : 74),
        span: 340 + rng() * 180,
      }
    })
    const phase = rng() * 1.2 + k * 1.8
    const base = -h + Math.min(12, h * 0.14)
    const edge = (x) => base + 1.6 * Math.sin(x / 24 + phase) + 1.1 * Math.cos(x / 15 + phase)
    return (c, dt) => {
      const line = new Path2D(),
        rise = (1 - smooth((dt - 85) / 325)) * 26
      c.save()
      c.translate(0, -rise)
      line.moveTo(-w * 1.5, -h * 1.6)
      let last = -w * 1.5
      for (const { x, radius: a, len, delay, span } of lobes) {
        const u = smooth((dt - delay) / span),
          y = edge(x),
          b = len * u
        for (let q = last; q < x - 1.45 * a; q += 2) line.lineTo(q, edge(q))
        line.lineTo(x - 1.45 * a, edge(x - 1.45 * a))
        line.bezierCurveTo(x - 0.58 * a, y, x - 0.92 * a, y + b, x, y + b)
        line.bezierCurveTo(x + 0.98 * a, y + b, x + 0.54 * a, y, x + 1.45 * a, edge(x + 1.45 * a))
        last = x + 1.45 * a
      }
      for (let q = last; q <= w * 1.5; q += 2) line.lineTo(q, edge(q))
      line.lineTo(w * 1.5, -h * 1.6)
      line.closePath()
      paint(c, line, '#df6886', '#ba526a', 1.5)
      for (const u of [-0.66, -0.21, 0.3]) {
        const q = u * w
        pen(c, 'M' + q + ' ' + (edge(q) - 6) + 'q5 -1 10 0', '#ffe6d680', 1.55)
      }
      c.restore()
    }
  }
  function variedDrops(g, p, k, rng) {
    const { w, h, style: i } = g,
      milk = i === 2,
      gauge = i === 4,
      pointed = i === 3 && g.outline === 'heart' && !g.cry
    const longSide = g.seed % 2 === k
    const phase = g.seed % 3
    const coords = pointed
      ? k
        ? [0.46]
        : [-0.55]
      : gauge
        ? k
          ? [-0.48, -0.08, 0.43]
          : [-0.38, 0.23, 0.61]
        : k
          ? [-0.46, 0.16]
          : [-0.13, 0.51]
    const main = gauge ? (k ? (phase ? 0 : 1) : phase ? 1 : 2) : k ? 0 : 1
    const hang = coords.map((u, j) => {
      const x = (u + 0.116 * (rng() - 0.5)) * w,
        y = edgeDistance(p, x, 0, 1)
      const big = !pointed && j === main
      const length = big ? (milk ? 19 : 22) + (longSide ? 6 : 0) + rng() * 3 : (k ? 9 : 12) + rng() * 5
      const radius = big ? (longSide ? 7 : 8) + rng() : 4.2 + rng() * 1.55
      const delay = (big ? 18 : 75) + rng() * 80 + j * 31
      return { x, y, length, radius, draw: pendant(p, x, length, radius, delay) }
    })
    return {
      hang,
      center: pointed
        ? [0, h - 6, (longSide ? 32 : 21) + rng() * 3, (longSide ? 8.7 : 7) + rng(), 25 + rng() * 85]
        : null,
    }
  }
  // The inner stroke belongs to the whole silhouette. Cover the inside of
  // each inset lobe only after all three outlines have been stroked.
  function cloudSeam(c, g, parts, paths, s) {
    const d = g.light ? 1 : 2
    const buf = (g.cloudInk ??= surface(512 * d, 512 * d))
    buf.setTransform(d, 0, 0, d, 0, 0)
    buf.clearRect(0, 0, 512, 512)
    buf.lineJoin = 'round'
    buf.lineCap = 'round'
    const rings = parts.map(({ m, art }) => {
      const ring = new Path2D(),
        sx = 1 - 5 / g.w,
        sy = 1 - 5 / g.h
      ring.addPath(art.p, { a: m.a * sx, b: m.b * sx, c: m.c * sy, d: m.d * sy, e: m.e, f: m.f })
      return ring
    })
    if (paths[2]) {
      const [a, b] = parts,
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.max(1, Math.hypot(dx, dy)),
        u = dx / d,
        v = dy / d
      const k = Math.min(0.78, Math.max(0.48, 1 - 5 / Math.min(18, g.w * 0.28, g.h * 0.39)))
      const narrow = new Path2D(),
        x = (1 - k) * v * v,
        y = (1 - k) * u * u,
        z = (1 - k) * u * v
      narrow.addPath(paths[2], { a: 1 - x, b: z, c: z, d: 1 - y, e: x * a.x - z * a.y, f: y * a.y - z * a.x })
      rings.push(narrow)
    }
    for (const ring of rings) paint(buf, ring, null, '#d8a1a2', 2.62 * s)
    buf.globalCompositeOperation = 'destination-out'
    for (const ring of rings) paint(buf, ring, '#fff')
    buf.globalCompositeOperation = 'source-over'
    c.drawImage(buf.canvas, 0, 0, 512, 512)
  }
  // One print across both panels. Soften the halftone before the inner seam.
  function connectedGauge(c, g, paths, s) {
    const { w, h, joinX, joinY, vertical } = g
    const W = Math.ceil(w + Math.abs(joinX) * 0.5 + 75),
      H = Math.ceil(h + Math.abs(joinY) * 0.5 + 75)
    if (!g.print) {
      const b = surface(4 * W, 4 * H)
      b.scale(2, 2)
      b.translate(W, H)
      b.fillStyle = '#ffe6ed0a'
      for (let j = -34; j <= 34; j++) b.fillRect(j * 11 - 2, -H, 3 + (((j + 50) * 7) % 5), 2 * H)
      b.beginPath()
      const rows = Math.ceil(H / 6.25),
        cols = Math.ceil(W / 6.25) + 1
      for (let row = -rows; row <= rows; row++)
        for (let col = -cols; col <= cols; col++) {
          const x = 6.25 * (col + (row & 1) * 0.5),
            y = row * 6.25
          const axis = vertical ? Math.abs(x / joinX) : Math.abs(y / joinY)
          const weight = smooth((axis - 0.24) / 0.21)
          if (!weight) continue
          const dist = (k) => Math.sqrt(0.45 * ((x + k * joinX) / w) ** 2 + 0.94 * ((y + k * joinY) / h) ** 2)
          const level = smooth((Math.min(dist(-0.5), dist(0.5)) - 0.24) / 0.77)
          const r = weight * (0.19 + level * 1.54)
          if (r > 0.15) {
            b.moveTo(x + r, y)
            b.arc(x, y, r, 0, TAU)
          }
        }
      b.fillStyle = '#ea849e50'
      b.fill()
      g.print = b.canvas
    }
    const d = g.light ? 1 : 2
    const mask = (g.printMask ??= surface(512 * d, 512 * d))
    mask.setTransform(d, 0, 0, d, 0, 0)
    mask.clearRect(0, 0, 512, 512)
    for (const path of paths) paint(mask, path, '#fff')
    mask.globalCompositeOperation = 'source-in'
    mask.drawImage(g.print, g.x - W * s, g.y - H * s, 2 * W * s, 2 * H * s)
    mask.globalCompositeOperation = 'source-over'
    c.drawImage(mask.canvas, 0, 0, 512, 512)
  }
  function planOrnaments(g) {
    const i = g.style,
      { w, h, vertical } = g
    const used = []
    const duo = [0, 1].map((k) => {
      const left = k === Number(vertical),
        side = left ? 'left' : 'right',
        seed = g.seed + 182 * k
      const p = outlines[k]
      const r = random(seed + 76)
      const gauge = i === 4,
        milk = i === 2
      const raw = i >= 1 && i <= 4 ? charms(p, w, h, seed, i === 1 ? 13 : i === 3 ? 18 : 19, i !== 1) : []
      const variation = random(Math.imul(seed, 0x712e382b) + i * 735)
      const { hang, center } =
        i >= 2 && i <= 4 && vertical ? variedDrops(g, p, k, variation) : { hang: [], center: null }
      const pointed = i === 3 && g.outline === 'heart' && !g.cry
      if (!vertical && k && i >= 2 && i <= 4) {
        for (const [j, u] of (pointed ? [0.61] : classicPalette[i].drops).entries()) {
          const big = j === (gauge ? 1 : 0),
            x = w * u,
            y = edgeDistance(p, x, 0, 1)
          hang.push({
            x,
            y,
            draw: pendant(
              p,
              x,
              pointed ? 13 : big ? (milk ? 23 : 27) : 11 + ((j * 7) % 9),
              pointed ? 5 : big ? 8 : 4.5 + 0.5 * (j % 3),
              big ? 20 : 68 + j * 35,
            ),
          })
        }
      }
      const crack = i === 9 ? brokenHeart(p, w, h, vertical && left ? -2.28 : -0.68) : null
      const wave = milk ? (vertical ? pairedCap(w, h, k, variation) : milkStream(p, w, h, true)) : null
      const bubbles = Array.from({ length: gauge ? 27 : i === 3 ? 17 : 0 }, () => [
        r() * 2 - 1,
        r(),
        r() * 2 + 0.9,
      ])
      let tone
      if (i === 0 || i === 5) {
        const base = surface(920, 880)
        base.scale(2, 2)
        base.translate(230, 220)
        if (i === 0) paper(images, base, p, w + 32, h + 36, 0.23)
        if (i === 5) memoFibres(base, p, w, h)
        tone = base.canvas
      }
      const seam = i === 6 ? Array.from({ length: 121 }, (_, j) => onRim(p, w, h, (TAU * j) / 120)) : []
      const anchors = i === 1 ? wingAnchors(p, g) : null
      const tape = i === 5 && g.cry === 'lean' ? onRim(p, w, h, vertical && !left ? -1.13 : -2.01) : null
      return {
        k,
        p,
        left,
        side,
        raw,
        anchors,
        tape,
        items: [],
        hang,
        center,
        pointed,
        wave,
        crack,
        bubbles,
        tone,
        seam,
      }
    })
    // Reserve the largest hearts first. Walk the rim in both directions;
    // never mirror the heart or clip a piece of it to make it fit.
    for (const j of [0, 1, 2])
      for (const l of duo) {
        const d = l.raw[j]
        if (!d) continue
        const peer = duo[1 - l.k],
          dir = l.k ? -1 : 1
        const free = (x, y, radius) => {
          const u = x - dir * g.joinX,
            v = y - dir * g.joinY
          if (onSurface(peer.p, u, v)) return false
          for (let a = 0; a < TAU; a += TAU / 16)
            if (onSurface(peer.p, u + Math.cos(a) * radius, v + Math.sin(a) * radius)) return false
          if (
            used.some(
              (pt) =>
                Math.hypot(pt.x - x - g.joinX * l.k, pt.y - y - g.joinY * l.k) < (pt.size + d.size) * 1.46 + 4,
            )
          )
            return false
          if (Math.abs(x) < w * 0.29 && Math.abs(y) < h * 0.88) return false
          if (
            i === 1 &&
            y < 0 &&
            (vertical ? Math.sign(x) === (l.left ? -1 : 1) : !l.k) &&
            Math.abs(x) > 0.39 * w &&
            Math.abs(x) < 0.9 * w
          )
            return false
          return true
        }
        const start = Math.atan2(d.y / h, d.x / w)
        const steps = 45
        for (let n = 0; n <= steps; n++) {
          const a = start + Math.ceil(n / 2) * 0.066 * (n % 2 ? -1 : 1)
          const [x, y] = n ? onRim(l.p, w, h, a) : [d.x, d.y]
          if (n && (Math.sign(x) !== Math.sign(d.x) || Math.abs(x) < 0.18 * w)) continue
          if (!free(x, y, d.size * 1.62 + 5)) continue
          l.items.push({ ...d, x, y })
          used.push({ x: x + l.k * g.joinX, y: y + l.k * g.joinY, size: d.size })
          break
        }
      }
    return duo
  }
  return function drawJoin(c, panels, s, elapsed, progress, opacity) {
    if (!panels.length) return
    const pair = (g.plan ??= planOrnaments(g)),
      { w, h, vertical, style: i } = g
    const pal = classicPalette[i],
      edge = g.input.edge ?? pal.edge,
      pale = i === 2,
      gauge = i === 4,
      wet = i >= 2 && i <= 4
    const pieces = panels.map((o, k) => {
      const dt = elapsed - k * delay,
        t = clamp(dt / g.duration)
      const alpha = smooth(t * (i >= 6 ? 5.4 : 4.7))
      const z = pair[k]
      const bell = (a, d) => Math.exp(-(((t - a) / d) ** 2)) * smooth((1 - t) * 6)
      const beat =
        bell(0.19, 0.033) + 0.55 * bell(0.32, 0.032) + 0.69 * bell(0.79, 0.044) + 0.26 * bell(0.89, 0.028)
      const visible = (x, y) => {
        if (!panels[1]) return 1
        const { a, b, c, d, e, f } = o.m,
          op = panels[1 - k]
        if (!onSurface(op.path, a * x + c * y + e, b * x + d * y + f)) return 1
        return k ? 0 : 1 - smooth(progress * 1.8)
      }
      return { ...z, ...o, dt, t, alpha, beat, visible }
    })
    const withUnit = (l, fn) => {
      c.save()
      const m = l.m
      c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
      c.globalAlpha *= l.alpha
      fn()
      c.restore()
    }
    c.save()
    c.globalAlpha = opacity * pieces[0].alpha
    c.lineCap = c.lineJoin = 'round'
    if (i === 1)
      for (const l of pieces)
        withUnit(l, () => horns(c, g.a, g.b, vertical ? l.side : l.k ? 'wing' : 'both', l.anchors))
    const paths = pieces.map((l) => l.path)
    if (paths.length === 2) {
      const [a, b] = pieces,
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.max(0.01, Math.hypot(dx, dy))
      const strip = new Path2D(),
        bridge = new Path2D()
      const r = Math.min(18, w * 0.28, h * 0.39) * s * progress
      strip.moveTo(0, -r)
      strip.bezierCurveTo(0.47 * d, -r, 0.5 * d, -r * 0.6, d, -r)
      strip.lineTo(d, r)
      strip.bezierCurveTo(0.5 * d, r * 0.6, 0.47 * d, r, 0, r)
      strip.closePath()
      bridge.addPath(strip, { a: dx / d, b: dy / d, c: -dy / d, d: dx / d, e: a.x, f: a.y })
      paths.push(bridge)
    }
    const stroke = (color, width, dx = 0, dy = 0) => {
      c.save()
      c.translate(dx * s, dy * s)
      for (const p of paths) paint(c, p, null, color, width * s)
      c.restore()
    }
    if (i === 0 || i === 6) stroke(i === 0 ? '#bb718a' : '#87a6ba', 5, 1, 3)
    if (i === 8) {
      stroke('#8ae2eb80', 2, -7, 4)
      stroke('#f490d6a3', 2, 8, -4)
    }
    stroke(edge, pal.width + (i === 5 ? 0.2 : 1.7))
    const inner = { 1: '#d88ba4', 3: '#d25574', 4: '#e594ac', 8: '#d5bfee', 9: '#d26f68' }[i]
    if (inner) stroke(inner, 2.65)
    for (const p of paths) paint(c, p, g.input.fill ?? pal.fill)
    if (gauge) connectedGauge(c, g, paths, s)
    for (const l of pieces) {
      const { p, dt, k } = l
      withUnit(l, () => {
        if (i === 5) c.rotate(-0.048)
        c.save()
        c.clip(l.art.p)
        if (l.tone) c.drawImage(l.tone, -230, -220, 460, 440)
        if (i !== 0 && i !== 5 && !gauge) matte(c, p)
        if (wet) {
          if (l.wave && (vertical || !k)) l.wave(c, dt)
          if (vertical || k) {
            if (gauge) gaugeWaves(c, w, h, dt, Math.exp(-(((dt - 365) / 182) ** 2)), l.bubbles)
            else if (pale)
              pool(
                c,
                '#ed9da6',
                '#e48994',
                1.3,
                (x) => h - 11 + 1.75 * Math.sin(x / 51 + dt * 0.0024) + 1.08 * Math.cos(x / 27 - dt * 0.0017),
              )
            else {
              const wave = pool(
                c,
                '#d95478',
                '#ffdfd4',
                2,
                (x) =>
                  h * (l.pointed ? 0.737 - 0.39 * Math.abs(x / w) : 0.765) +
                  Math.sin(x / 16 + dt * 0.005) * 3.6 +
                  Math.sin(x / 33 - dt * 0.007) * 3.1 +
                  22 * (1 - ease(dt / 460)),
              )
              c.clip(wave)
              for (const [a, b, r] of l.bubbles)
                spot(c, w * a, h * (1 - ((b + dt * 0.00084) % 1) * 0.46), r, '#ffd6ce8f')
            }
          }
        } else if (i === 5) {
          c.strokeStyle = '#b5948b80'
          c.lineWidth = 1
          const rows = k ? g.second : g.rows
          for (let a = 0; a < rows.length; a++) {
            const v = (a - (rows.length - 1) / 2) * g.font * 1.3
            c.beginPath()
            if (vertical) {
              c.moveTo(v - 12, -h + 12)
              c.lineTo(v - 12, h - 12)
            } else {
              c.moveTo(-w + 12, v + 12)
              c.lineTo(w - 12, v + 12)
            }
            c.stroke()
          }
        }
        c.restore()
      })
    }
    if (i === 0) cloudSeam(c, g, pieces, paths, s)
    for (const l of pieces)
      withUnit(l, () => {
        const { p, dt, t, k, beat, visible } = l
        const at = (x, y, fn) => {
          const v = visible(x, y)
          if (v <= 0) return
          c.save()
          c.globalAlpha *= v
          fn()
          c.restore()
        }
        const side = l.left ? -1 : 1
        if (i === 0 || i === 6) {
          const inner = new Path2D()
          let last = false
          for (const [x, y] of l.seam) {
            const X = x * (1 - 5 / w),
              Y = y * (1 - 5 / h)
            if (visible(x, y) < 0.95 || visible(X, Y) < 0.95 || visible(x * 1.09, y * 1.09) < 0.95) {
              last = false
              continue
            }
            if (last) inner.lineTo(X, Y)
            else inner.moveTo(X, Y)
            last = true
          }
          c.save()
          if (i === 6) c.setLineDash([11, 4, 22, 3, 4, 3])
          paint(c, inner, null, i === 6 ? '#7e98ad' : '#d8a1a2', 1.28)
          c.restore()
          if (i === 0) {
            const [x, y] = onRim(p, w, h, l.left ? 2.27 : 0.85)
            for (let n = 0; n < 3; n++) pen(c, 'M' + (x - 5 + n * 5) + ' ' + (y - 5) + 'l-4 8', '#dd8a9a', 2.15)
          } else {
            const [x, y] = onRim(p, w, h, l.left ? -2.49 : -0.72)
            const rise = 5 * Math.sin(Math.PI * t * 3) * (1 - t)
            dryTear(c, x, y + rise, 1.15, side * 0.26)
            dryTear(c, x + side * 17, y + 11 + rise, 0.62, side * 0.57)
            if (!l.left) {
              c.translate(w + 3, 9 + rise)
              const line = 'M0 2 Q13 10 22 3 M4 11 Q11 16 17 14'
              pen(c, line, '#35425c', 5)
              pen(c, line, '#d4f4fb', 2)
            }
          }
        }
        if (i === 5) {
          c.rotate(-0.048)
          const r = random(92)
          if (!k || vertical) {
            c.save()
            if (l.tape) c.translate(...l.tape)
            else c.translate((vertical ? side : -1) * w * 0.46, -h + 2)
            c.rotate(side * 0.17)
            c.fillStyle = 'rgba(187,75,111,.16)'
            for (let j = 0; j < 70; j++) c.fillRect(-29 + r() * 4, -8 + r() * 15, 50 + r() * 8, 1 + r() * 2)
            c.restore()
          }
          if (k || vertical) {
            c.translate(w - 19, h - 16)
            paint(c, new Path2D('M0 16Q5 9 0 0L18 0Z'), '#d2ae91', '#9c7164', 1.2)
          }
        }
        if (i === 8) {
          const u = 5 * Math.sin(t * TAU * 1.66) * Math.sin(Math.PI * t)
          for (const [a, r] of l.left
            ? [
                [-2.3, 15],
                [2.57, 10],
              ]
            : [
                [-0.82, 19],
                [0.62, 10],
              ]) {
            const [x, y] = onRim(p, w, h, a)
            at(x, y, () => spiral(c, x - u, y, r, side))
          }
        }
        if (i === 9) {
          c.shadowColor = '#ff443b'
          c.shadowBlur = beat * 18
          c.save()
          if (!vertical && !k) {
            c.translate(-w * 0.54, h * 0.72)
            c.scale(Math.min(1, w / 158), 0.75)
          } else {
            c.translate(0, vertical ? h * 0.81 : h + (g.speech ? 0 : 5))
            c.scale(Math.min(1, w / 64), 0.92)
          }
          const trace = 'M-54 0H-25L-20 -4L-15 3L-9 -14L-3 10L4 -3L10 0H36M43 0H49'
          pen(c, trace, '#250f1a', 6)
          pen(c, trace, '#ff665e', 2.5)
          c.restore()
          l.crack(c, beat, t)
        }
        if (wet && (vertical || k)) {
          const age = dt - (gauge ? 95 : g.duration * 0.41)
          if (l.pointed) at(0, h, () => bead(c, l.center ?? [0, h - 6, 31, 9, 30], age))
          for (const drop of l.hang) at(drop.x, drop.y, () => drop.draw(c, age, pale))
        }
        if (i === 1 || wet) {
          for (const [j, d] of l.items.entries())
            at(d.x, d.y, () => {
              drawHearts(
                c,
                [d],
                pal.hearts || '#e27a98',
                pal.ink || '#331a34',
                pale,
                1 + (gauge ? 0.12 * Math.exp(-(((dt - 365) / 182) ** 2)) : 0),
              )
              if (gauge && !j) splash(c, d.x, d.y, dt)
            })
        }
      })
    c.restore()
  }
}
