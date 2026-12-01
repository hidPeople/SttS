// A stamp follows the pressure and angle of a short forward stroke and its return.
// Each pass gets a separate wear mask so gaps reveal the wax already beneath it.
export function returnStrokes(canvas, Path2D, w, h, seed, worn, surface = 'panel') {
  const singleStroke = surface === 'strip', dialogue = surface === 'dialogue', animate = singleStroke || dialogue;
  const runs = [];
  let state = seed >>> 0;
  const rng = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const large = w > 200, radius = singleStroke ? h * .33 : 16, stamps = [], nibs = [];
  for (let index = 0; index < 7; index++) {
    const nib = canvas(64, 64), c = nib.getContext('2d'), hull = new Path2D();
    const gray = 117 + Math.round(rng() * 23);
    for (let k = 0; k < 60; k++) {
      const a = k * Math.PI / 30, cs = Math.cos(a), sn = Math.sin(a), rough = .92 + rng() * .08;
      const x = 32 + Math.sign(cs) * Math.pow(Math.abs(cs), .73) * 28 * rough;
      const y = 32 + Math.sign(sn) * Math.pow(Math.abs(sn), .66) * 27 * rough + cs * 2;
      if (k)
        hull.lineTo(x, y);
      else
        hull.moveTo(x, y);
    }
    hull.closePath();
    c.fillStyle = `rgb(${gray}, ${gray}, ${gray})`;
    c.fill(hull);
    // The end caps keep their granular pigment. Long-edge wear uses the finished silhouette.
    for (let k = 0; k < 155; k++) {
      const a = rng() * Math.PI * 2, d = .89 + rng() * .23;
      const width = .6 + rng() * 2.2, height = .5 + rng() * 1.7;
      if (Math.abs(Math.cos(a)) < .74) continue;
      c.fillStyle = k % 3 ? 'rgba(147,147,147,.56)' : 'rgba(99,99,99,.4)';
      c.fillRect(32 + 29 * d * Math.cos(a), 32 + 28 * d * Math.sin(a), width, height);
    }
    c.save();
    c.clip(hull);
    for (let k = 0; k < 24; k++) {
      c.fillStyle = k % 3 ? 'rgba(170,170,170,.45)' : 'rgba(78,78,78,.30)';
      c.fillRect(rng() * 40, rng() * 64, 6 + rng() * 24, .5 + rng());
    }
    c.restore();
    nibs.push(nib);
  }
  let clock = 0;
  function pass(x0, y0, x1, y1, half, index) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    if (length < 1)
      return;
    const n = Math.max(5, Math.ceil(length / (large ? 4 : 1.55)));
    const phase = rng() * 6.283, tip = nibs[index % 7], angle = -.22;
    const cost = length + (large ? 16 : 3), start = clock;
    if (worn)
      runs.push({ first: stamps.length, end: stamps.length + n + 1 });
    for (let k = 0; k <= n; k++) {
      const t = k / n, eased = t * t * (3 - 2 * t), mid = Math.sin(Math.PI * eased);
      const force = .77 + .34 * mid + .065 * Math.sin(phase + eased * 7);
      const bend = half * .35 * mid * Math.sin(phase + eased * 4);
      const x = x0 + (x1 - x0) * eased, y = y0 + (y1 - y0) * eased + bend;
      stamps.push({ tip, x, y, angle: angle + .10 * Math.sin(phase + eased * 3), w: half * 1.05 * force, h: half * 2.4 * force, at: start + t * cost });
    }
    clock += cost + (large ? 9 : 2);
  }
  const marginX = large ? 17 : 6, marginY = radius + 2;
  const count = singleStroke ? 1 : Math.ceil((h - 2 * marginY) / (radius * .96)) + 1;
  for (let j = 0; j < count; j++) {
    const y = singleStroke ? h / 2 : marginY + j * (h - 2 * marginY) / (count - 1);
    const l = marginX + rng() * (large ? 11 : 4), r = w - marginX - rng() * (large ? 11 : 4);
    // A fixed stride and uniform pressure read as regularly spaced scallops along the rim.
    const freehand = dialogue && (j < 2 || j >= count - 2);
    let startY = y;
    for (let x = l, k = 0; x < r; k++) {
      const run = singleStroke ? w : freehand ? 70 + rng() * 195 : 166;
      const end = Math.min(r, x + run * (.97 + .12 * rng()));
      const endY = freehand ? y + (rng() - .5) * 9 : y;
      const pressure = freehand ? radius * (.79 + rng() * .43) : radius;
      pass(x, startY + radius * .34, end, endY - radius * .27, pressure, j + k);
      pass(end, endY - radius * .27, Math.max(x, end - run * .29), startY + radius * .39, pressure * .92, j + k + 2);
      if (singleStroke) break;
      x += run * (freehand ? .62 + rng() * .25 : .79);
      startY = endY;
    }
  }
  if (!singleStroke) {
    // Leave room for the tilted nib and loose crumbs. Move only the outer rows.
    const band = Math.min(64, h / 2);
    let topScale = 1, bottomScale = 1;
    for (const p of stamps) {
      const extent = (Math.abs(Math.sin(p.angle)) * p.w + Math.abs(Math.cos(p.angle)) * p.h) / 2;
      const room = band - 2 - extent;
      if (p.y < band) topScale = Math.min(topScale, room / (band - p.y));
      if (p.y > h - band) bottomScale = Math.min(bottomScale, room / (p.y - (h - band)));
    }
    for (const p of stamps) {
      if (p.y < band) p.y = band - (band - p.y) * topScale;
      else if (p.y > h - band) p.y = h - band + (p.y - (h - band)) * bottomScale;
    }
  }
  function stamp(c, p, left = 0, top = 0) {
    c.setTransform(Math.cos(p.angle), Math.sin(p.angle), -Math.sin(p.angle), Math.cos(p.angle), p.x - left, p.y - top);
    c.drawImage(p.tip, -p.w / 2, -p.h / 2, p.w, p.h);
  }
  const full = canvas(w, h), fullCtx = full.getContext('2d');
  if (worn) {
    // Wear is local to one pass. Dragging the next pass across it deposits fresh wax.
    let grainSeed = (seed ^ 0x43ac21f7) >>> 0;
    const grain = () => { grainSeed = (Math.imul(grainSeed, 1664525) + 1013904223) >>> 0; return grainSeed / 4294967296; };
    for (const run of runs) {
      const segment = stamps.slice(run.first, run.end);
      const pad = Math.ceil(Math.max(...segment.map(p => Math.hypot(p.w, p.h))) / 2) + 1;
      const x = Math.floor(Math.min(...segment.map(p => p.x))) - pad, y = Math.floor(Math.min(...segment.map(p => p.y))) - pad;
      const rw = Math.ceil(Math.max(...segment.map(p => p.x))) + pad - x + 1, rh = Math.ceil(Math.max(...segment.map(p => p.y))) + pad - y + 1;
      const tile = canvas(rw, rh), ctx = tile.getContext('2d'), wear = canvas(rw, rh), g = wear.getContext('2d');
      for (const p of segment)
        stamp(ctx, p, x, y);
      ctx.resetTransform();
      const data = ctx.getImageData(0, 0, rw, rh).data;
      const alpha = (i, j) => data[(j * rw + i) * 4 + 3];
      for (let row = 0; row < rh; row++) {
        let l = 0, r = rw - 1;
        while (l <= r && alpha(l, row) < 52)
          l++;
        while (r >= l && alpha(r, row) < 52)
          r--;
        if (l > r)
          continue;
        const reach = Math.min((r - l) * .20, large ? 16 : 6);
        for (const side of [-1, 1]) {
          for (let i = 0; i < reach * 1.2; i++) {
            const inset = grain() * reach;
            if (grain() > (1 - inset / reach) ** 1.5) continue;
            const cx = side < 0 ? l + inset : r - inset, cy = row + grain();
            const width = .7 + grain() * 1.95, height = .45 + grain();
            g.globalAlpha = .30 + grain() * .49;
            g.fillRect(cx - width / 2, cy - height / 2, width, height);
          }
        }
      }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(wear, 0, 0);
      if (animate)
        Object.assign(run, { x, y, tile, wear });
      fullCtx.drawImage(tile, x, y);
    }
    // Trim from outside the assembled silhouette. A mask on each pass would also wear
    // the seams between rows and the return stroke, leaving cuts inside the fill.
    const outlineMask = canvas(w, h), outline = outlineMask.getContext('2d');
    const pixels = fullCtx.getImageData(0, 0, w, h).data;
    for (const side of [-1, 1]) {
      const outer = side < 0 ? 0 : h - 1;
      let left = marginX + Math.floor(grain() * 5);
      while (left < w - marginX) {
        const length = Math.round((large ? 24 : 13) * (1 + grain()));
        const depth = .65 + grain() * .65;
        for (let dx = 0; dx < length && left + dx < w - marginX; dx++) {
          const col = left + dx;
          let row = outer;
          while (row >= 0 && row < h && pixels[(row * w + col) * 4 + 3] < 32) row -= side;
          if (row < 0 || row >= h) continue;
          const trim = depth * Math.sin(Math.PI * dx / length) ** 2;
          if (side < 0) outline.fillRect(col, 0, 1, row + trim);
          else outline.fillRect(col, row + 1 - trim, 1, h - row - 1 + trim);
        }
        left += length + 2 + Math.floor(grain() * 5);
      }
    }
    function trimOutline(context) {
      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.drawImage(outlineMask, 0, 0);
      context.restore();
    }
    trimOutline(fullCtx);
    if (!animate)
      return { canvas: full };
    const trail = canvas(w, h), c = trail.getContext('2d'), settled = canvas(w, h), done = settled.getContext('2d');
    const scratch = canvas(Math.max(...runs.map(r => r.tile.width)), Math.max(...runs.map(r => r.tile.height)));
    const active = scratch.getContext('2d');
    let next = 0, lastTime = -1;
    return { canvas: full, trailAt(fraction) {
        const time = fraction * clock;
        if (time < lastTime) {
          next = 0;
          done.clearRect(0, 0, w, h);
        }
        lastTime = time;
        while (next < runs.length && stamps[runs[next].end - 1].at <= time) {
          const r = runs[next++];
          done.drawImage(r.tile, r.x, r.y);
        }
        c.clearRect(0, 0, w, h);
        c.drawImage(settled, 0, 0);
        const r = runs[next];
        if (r && stamps[r.first].at <= time) {
          active.clearRect(0, 0, scratch.width, scratch.height);
          for (let k = r.first; k < r.end && stamps[k].at <= time; k++)
            stamp(active, stamps[k], r.x, r.y);
          active.resetTransform();
          active.globalCompositeOperation = 'destination-out';
          active.drawImage(r.wear, 0, 0);
          active.globalCompositeOperation = 'source-over';
          c.drawImage(scratch, r.x, r.y);
        }
        trimOutline(c);
        return trail;
      } };
  }
  for (const p of stamps)
    stamp(fullCtx, p);
  fullCtx.resetTransform();
  if (!animate)
    return { canvas: full };
  const trail = canvas(w, h), trailCtx = trail.getContext('2d');
  let cursor = 0, previous = -1;
  return { canvas: full, trailAt(fraction) {
      if (fraction < previous) {
        trailCtx.clearRect(0, 0, w, h);
        cursor = 0;
      }
      previous = fraction;
      while (cursor < stamps.length && stamps[cursor].at <= fraction * clock)
        stamp(trailCtx, stamps[cursor++]);
      trailCtx.resetTransform();
      return trail;
    } };
}
