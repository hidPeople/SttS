export const bounded = (v, min, max, fallback) => Math.max(min, Math.min(max, Number.isFinite(v) ? v : fallback))
export function reactionAlpha(speech, shape = {}, defaults = {}, text = false) {
  const shared = text
    ? speech
      ? defaults.speechTextTransparency
      : defaults.thoughtTextTransparency
    : speech
      ? defaults.speechTransparency
      : defaults.thoughtTransparency
  return (
    (100 - bounded(text ? shape.textTransparency : shape.transparency, 0, 100, bounded(shared, 0, 100, 0))) / 100
  )
}
export function thoughtDots(i, dots, lengths = {}) {
  const ratio = bounded(lengths.thoughtLength, 50, 150, 100) / 100
  // Reserve the left animation margin and keep the two automatic dots distinct.
  const middle = bounded(90 - bounded(lengths.bodyToMiddle, 15, 55, 26) * ratio, 38, 75.5, 64)
  const small = Math.min(middle - 18, middle - bounded(lengths.middleToSmall, 12, 55, 29) * ratio)
  const source = dots ?? [
    { x: small, y: 15, radius: i >= 6 ? 6.3 : 6.4 },
    { x: middle, y: 5, radius: 10.5 },
  ]
  return source.slice(0, 5).map((d, k) => {
    const radius = bounded(d.radius, 2, 15, 6)
    return {
      radius,
      x: bounded(d.x, radius + 13, 86 - radius, 35),
      y: bounded(d.y, -42, 42, 0),
      aspect: bounded(d.aspect, 0.5, 1.5, 1),
      delay: bounded(d.delay, 0, 95, (k * 100) / source.length),
    }
  })
}
// Shared by the painter, hit testing and the editor. Distances are deltas from
// a text-sized frame. No value here feeds back into the line breaker.
export function reactionGeometry(i, speech, rows, font, lineWidth, input = {}, lengths = {}, format = {}) {
  const vertical = !!format.vertical,
    cry = format.cry,
    comic = i >= 10
  const cryIndex = ['sharp', 'twitch', 'double', 'loose', 'lean', 'waist'].indexOf(cry ?? '')
  const pairHeight = 420
  const stageHeight = vertical || format.link || comic || cry ? pairHeight : 240
  const index = i
  if (comic) i = 2
  const tired = i >= 6
  const baseW = vertical
    ? Math.max(49, rows * 0.66 * font + (cry || comic ? 32 : 25))
    : tired
      ? Math.max(78, lineWidth / 2 + 39)
      : Math.max(77, lineWidth / 2 + 33)
  const baseH = vertical
    ? Math.max(78, lineWidth / 2 + (cry || comic || i === 9 ? 42 : 30))
    : tired
      ? rows * 0.66 * font + 27
      : Math.max(44, font * rows * 0.66 + 23)
  const outline =
    (speech && input.outline === 'cloud' ? 'round' : input.outline) ??
    (i === 5 ? 'paper' : speech ? (i === 3 ? 'heart' : 'round') : i < 2 ? 'cloud' : 'puff')
  const dw = [5, 5, 5, 24, 8, 0][i] ?? 0,
    dh = [speech ? 2 : 0, 4, 0, speech ? 22 : 6, 0, -3][i] ?? 0
  const ext = [10, 14, 5, 24, 8, 0][i] ?? 0
  const tail = !cry && speech && outline !== 'paper'
  const heart = outline === 'heart'
  const [len, tip] = [[37, 20], [33, 11], [33, 18], [32, 9], [34, 16], [33, 12], [34, 13], [], [31, 18], [31, 12]][
    i
  ]
  const ranges = {}
  function limit(key, v, lo, hi, def) {
    ranges[key] = [Math.ceil(lo), Math.max(Math.ceil(lo), Math.floor(hi))]
    return bounded(v, ...ranges[key], def)
  }
  const width = limit('width', input.width, -12, Math.min(24, 186 - baseW - ext), 0)
  const height = limit(
    'height',
    input.height,
    -10,
    Math.max(0, Math.min(21, (vertical ? 170 : 96) - baseH - dh)),
    0,
  )
  const a = baseW + width,
    b = baseH + height,
    half = a + ext
  const w = a + (i === 0 && !speech ? -1 : i === 3 && !speech ? 17 : dw),
    h = b + dh
  const inkH = vertical ? lineWidth / 2 : rows * font * 0.66,
    inkW = vertical ? rows * font * 0.66 : lineWidth / 2
  const cy = limit('textY', input.textY, Math.max(-15, -(b - inkH - 6)), Math.min(15, b - inkH - 6), 0)
  const cx = limit('textX', input.textX, Math.max(-20, inkW + 8 - a), Math.min(20, a - inkW - 8), 0)
  const upper = limit('upper', input.upper, -Math.min(29, h - 7), -3, heart ? -7 : -9)
  const lower = limit('lower', input.lower, 3, Math.min(29, h - 7), heart ? 16 : 14)
  const length = limit(
    'length',
    input.length,
    12,
    Math.min(60, 226 - w),
    len + bounded(lengths.speechLength, 12, 60, 34) - 34,
  )
  const lift = limit('tip', input.tip, -Math.min(39, h - 3), Math.min(39, h - 3), tip)
  const originalTail =
    length === len && lift === tip && upper === (heart ? -7 : -9) && lower === (heart ? 16 : 14) && !input.curve
  const curve = limit('curve', input.curve, -Math.min(8, (lower - upper) / 3), Math.min(8, (lower - upper) / 3), 0)
  const [rx, ry] = [
    [w, h],
    [b * 0.88, b * 0.76],
    [b * 0.9, b * 0.87],
    [24, 24],
    [24, 24],
    [12, 12],
    [w, h],
    [],
    [w * 0.78, h],
    [21, 17],
  ][i]
  const cornerX = limit('cornerX', input.cornerX, 0, 100, 100 * Math.min(1, rx / w))
  const cornerY = limit('cornerY', input.cornerY, 0, 100, 100 * Math.min(1, ry / h))
  const lobes = Math.round(limit('lobes', input.lobes, 8, 22, i === 0 && rows > 1 ? 14 : 12 - (i === 0 ? 1 : 0)))
  const swell = limit(
    'swell',
    input.swell,
    3,
    outline === 'cloud' ? Math.min(18, lobes + 4) : 22,
    [12, 12, 15, 16, 13, 12, 11, 9, 14, 10][i],
  )
  const duration = limit(
    'duration',
    input.duration,
    100,
    2500,
    comic ? ([1, 3, 5, 6, 8].includes(index - 10) ? 310 : 205) : ([330, 335, 395, 550, 330, 450][i] ?? 1190),
  )
  const dotStroke = 1.9
  const strokeWidth = [2, 3.5, 3, 3.5, 4.5, 1, 2, 0, 8, 4.5][i]
  const pairX = vertical ? -w * 1.65 : w * 0.6,
    pairY = vertical ? h * 0.36 : h * 1.6
  const joinX = format.link ? pairX : 0,
    joinY = format.link ? pairY : 0
  const tailRight = !!format.aim?.right && !cry
  const tailSecond = !!format.link && !format.aim?.firstOnly && vertical !== tailRight
  return {
    tailRight,
    tailSecond,
    joinDelay: format.joinDelay ?? 445,
    vertical,
    cry,
    cryIndex,
    comic,
    stageHeight,
    joinX,
    joinY,
    seed: 0,
    second: undefined,
    bodyAlpha: reactionAlpha(speech, input, lengths),
    textAlpha: reactionAlpha(speech, input, lengths, true),
    style: index,
    strokeWidth,
    dotStroke,
    speech,
    a,
    b,
    w,
    h,
    half,
    width,
    height,
    outline,
    tail,
    originalTail,
    upper,
    lower,
    length,
    tip: lift,
    curve,
    cornerX,
    cornerY,
    lobes,
    swell,
    pairX,
    pairY,
    pairHeight,
    automatic: !!format.automatic,
    light: !!format.light,
    textX: cx,
    textY: cy,
    duration,
    ranges,
    dots: cry ? [] : thoughtDots(i, input.dots, lengths),
    input,
  }
}
// Apply after text layout. Tail placement must not affect the fitted size or
// line breaks, including when the same frame is rebuilt without a tail.
export function aimFreeReaction(g, aim, defaults) {
  if (aim.hidden) {
    g.tail = false
    g.dots = []
    return
  }
  if (g.cry || (g.speech && !g.tail)) return
  const side = g.tailRight ? 1 : -1,
    offset = g.tailSecond ? 0.5 : -0.5
  const weight =
    bounded(g.input.follow ?? (g.speech ? defaults.speechFollow : defaults.thoughtFollow), 0, 100, 0) / 100
  const anchorX = (g.joinX * offset + side * g.w) * g.scale
  const anchorY = g.joinY * offset * g.scale
  const dx = Math.max(1, side * (aim.x - anchorX))
  const dy = aim.y - anchorY
  if (g.tail) {
    const mid = (g.upper + g.lower) / 2
    const slope = bounded((dy - mid * g.scale) / dx, -1.65, 1.65, 0)
    const reach = Math.min(g.length, 90 / Math.max(0.01, Math.abs(slope)))
    g.length += (reach - g.length) * weight
    g.tip += (mid + reach * slope - g.tip) * weight
    if (weight) g.originalTail = false
  } else {
    const slope = bounded(dy / dx, -1.35, 1.35, 0)
    for (const d of g.dots) {
      const distance = 90 - d.x
      d.x = g.x + anchorX + side * distance
      d.y = anchorY + d.y * (1 - weight) + distance * slope * weight
    }
  }
}
