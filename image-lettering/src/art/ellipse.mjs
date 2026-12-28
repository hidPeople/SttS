const minBodyRadius = 12
export function enclosingEllipse(input) {
  const points = input.filter((p, i) => input.findIndex((q) => q.x === p.x && q.y === p.y) === i)
  if (points.length <= 2) {
    const [a, b = a] = points
    const dx = b.x - a.x,
      dy = b.y - a.y,
      angle = Math.atan2(dy, dx)
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      angle,
      cos: Math.cos(angle),
      sin: Math.sin(angle),
      rx: Math.hypot(dx, dy) / 2 + minBodyRadius,
      ry: minBodyRadius,
    }
  }
  // Khachiyan iteration for larger sets. The small diagonal term stabilizes
  // collinear data but is too small to serve as a visible margin.
  const weights = points.map(() => 1 / points.length)
  const sum = (fn) => points.reduce((n, p, i) => n + weights[i] * fn(p), 0)
  for (let k = 0; ; k++) {
    const x = sum((p) => p.x),
      y = sum((p) => p.y)
    const a = sum((p) => (p.x - x) ** 2) + 0.01,
      b = sum((p) => (p.x - x) * (p.y - y)),
      d = sum((p) => (p.y - y) ** 2) + 0.01
    const angle = Math.atan2(2 * b, a - d) / 2,
      cos = Math.cos(angle),
      sin = Math.sin(angle)
    const delta = Math.hypot(a - d, 2 * b),
      u = (a + d + delta) / 2,
      v = (a + d - delta) / 2
    const distances = points.map(
      (p) => ((p.x - x) * cos + (p.y - y) * sin) ** 2 / u + ((p.y - y) * cos - (p.x - x) * sin) ** 2 / v,
    )
    const max = Math.max(...distances)
    if (max < 2.001 || k >= 240) {
      const rx = Math.sqrt(u * Math.max(2, max)),
        ry = Math.sqrt(v * Math.max(2, max))
      const margin = Math.max(0, minBodyRadius - ry)
      return { x, y, angle, cos, sin, rx: rx + margin, ry: ry + margin }
    }
    const step = (max - 2) / (3 * max),
      index = distances.indexOf(max)
    for (let i = 0; i < weights.length; i++) weights[i] = weights[i] * (1 - step) + (i === index ? step : 0)
  }
}

export function ellipseDistance({ x, y }, e) {
  const dx = x - e.x,
    dy = y - e.y
  return Math.hypot((dx * e.cos + dy * e.sin) / e.rx, (dy * e.cos - dx * e.sin) / e.ry)
}
