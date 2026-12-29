/** Keep the usual leading when it fits. Tight lines still leave room for underlines. */
export function cardLineMetrics(count: number, fontSize: number, glyphHeight: number, maxHeight: number) {
  const preferred = fontSize + 3 * Math.min(1, fontSize / 10);
  const minimum = Math.max(fontSize * 1.15, glyphHeight + 1);
  const intervals = Math.max(0, count - 1);
  const lastLine = glyphHeight + 0.5;
  const available = intervals ? (maxHeight - lastLine) / intervals : preferred;
  const lineHeight = Math.min(preferred, Math.max(minimum, available));
  return { lineHeight, height: lineHeight * intervals + lastLine };
}

/** Reflow at half-pixel font steps; find the largest fitting size in bounded work. */
export function fitCardTextLayout<T extends { height: number }>(maxHeight: number, layout: (fontSize: number) => T): T & { fontSize: number } {
  const full = layout(13);
  if (full.height <= maxHeight) return { ...full, fontSize: 13 };
  let best = { ...layout(1), fontSize: 1 };
  let low = 3, high = 25;
  while (low <= high) {
    const step = Math.floor((low + high) / 2);
    const result = layout(step / 2);
    if (result.height <= maxHeight) { best = { ...result, fontSize: step / 2 }; low = step + 1; }
    else high = step - 1;
  }
  return best;
}
