import { SMOG_DEFAULTS, SMOG_LAYERS, type ConversationSmogSettings, CONVERSATION_TRANSITIONS as STYLE, type ConversationBackgroundTransition } from '../data/conversationTransitions';

export function backgroundTransitionSettings(config: ConversationBackgroundTransition, style = STYLE) {
  const duration = config.type === 'cut' ? 0 : Math.max(0, config.duration ?? style.durations[config.type]);
  const shakeStartMs = Math.max(0, config.shakeStartMs ?? 0);
  const shakeDurationMs = Math.max(0, config.shakeDurationMs ?? 0);
  return {
    type: config.type, duration, shakeStartMs, shakeDurationMs,
    totalDuration: Math.max(duration, shakeDurationMs ? shakeStartMs + shakeDurationMs : 0),
    showText: config.showText ?? style.showText,
    originX: Math.max(0, Math.min(1, config.originX ?? style.originX)),
    originY: Math.max(0, Math.min(1, config.originY ?? style.originY)),
    feather: Math.max(0, Math.min(0.9, config.feather ?? style.feather)),
  };
}

export function backgroundTransitionFrame(type: ConversationBackgroundTransition['type'], progress: number, style = STYLE) {
  const p = Math.max(0, Math.min(1, progress));
  if (type === 'flash') {
    const frames = style.flashFrames;
    const next = frames.findIndex(frame => frame.at >= p);
    if (next <= 0) return { alpha: frames[next === 0 ? 0 : frames.length - 1].alpha, swapped: p >= style.flashSwitchAt };
    const a = frames[next - 1], b = frames[next];
    const t = (p - a.at) / Math.max(0.0001, b.at - a.at);
    return { alpha: a.alpha + (b.alpha - a.alpha) * t, swapped: p >= style.flashSwitchAt };
  }
  return { alpha: Math.sin(Math.PI / 2 * Math.min(1, Math.min(p, 1 - p) / 0.45)), swapped: p >= 0.5 };
}

/** Fully cover every corner, including the transparent feather at the circle's edge. */
export function backgroundRevealRadius(width: number, height: number, x: number, y: number, feather: number): number {
  return Math.hypot(Math.max(x, 1 - x) * width, Math.max(y, 1 - y) * height) / (1 - feather);
}

type ShakePattern = ConversationBackgroundTransition['shakePattern'];
export function backgroundShakeY(phase: number, style = STYLE, pattern: ShakePattern = 'smooth') {
  if (phase <= 0 || phase >= 1) return 0;
  const frames = pattern === 'bounce' ? style.bounceFrames : pattern === 'tremble' ? style.trembleFrames : style.shakeFrames;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    if (phase > b.at || b.at <= a.at) continue;
    const t = Math.max(0, (phase - a.at) / (b.at - a.at));
    const mix = pattern === 'bounce' ? (i % 2 ? t * t : 1 - (1 - t) ** 2) : t * t * (3 - 2 * t);
    return a.y + (b.y - a.y) * mix;
  }
  return 0;
}

export function conversationMotion(options: ReturnType<typeof backgroundTransitionSettings>, elapsed: number,
  pattern: ShakePattern, width: number, style = STYLE) {
  const { duration, shakeStartMs, shakeDurationMs } = options;
  const p = duration ? Math.min(1, Math.max(0, elapsed / duration)) : 1;
  const y = shakeDurationMs ? backgroundShakeY((elapsed - shakeStartMs) / shakeDurationMs, style, pattern) : 0;
  const edge = width * Math.cos(p * Math.PI / 2);
  return { p, y, edge, foldAlpha: Math.sin(p * Math.PI) * style.pageFoldAlpha };
}

// The old image occupies the polygon above this boundary. Only the Y offset advances.
export function jaggedWipe(p: number, width: number, height: number, style = STYLE) {
  const teeth = Math.max(1, Math.min(100, Math.round(style.jaggedTeeth)));
  const depth = Math.max(0, style.jaggedHeight);
  const line = height - (height + depth) * p;
  const points = [{ x: 0, y: -depth - 1 }];
  for (let i = 0; i <= teeth * 2; i++) {
    points.push({ x: width * i / (teeth * 2), y: line + (i % 2 ? depth : 0) });
  }
  points.push({x: width, y: -depth - 1});
  return points;
}

export function wakeWipe(p: number, height: number, style = STYLE) {
  const at = Math.max(.01, Math.min(.99, style.wakeDarkAt));
  const width = Math.max(0, style.wakeFeather);
  const swapped = p >= at;
  const edge = swapped ? height - (height + width) * (p - at) / (1 - at) : height;
  return { swapped, edge, width, alpha: swapped ? 1 : (1 - Math.cos(Math.PI * p / at)) / 2 };
}

export function smogLayout(settings: ConversationSmogSettings = {}, width = 1280, defaults = SMOG_DEFAULTS, layers = SMOG_LAYERS) {
  const o = { ...defaults, ...settings };
  const scale = width / 1920 * o.scale;
  return layers.map((layer, index) => {
    const frontIndex = layers.length - 1 - index;
    const dx = o.mirrorX ? -layer.x * scale - frontIndex * 10 * o.scale : layer.x * scale;
    return { ...layer, scale, x: o.anchorX + dx, y: o.anchorY + layer.y * scale,
      delay: o.delayMs + frontIndex * o.intervalMs,
      fadeMs: o.fadeMs, shrinkMs: o.shrinkMs, expandMs: o.expandMs,
      exitDelay: o.exitDelayMs + index * o.exitIntervalMs, exitFadeMs: o.exitFadeMs };
  });
}

export const smogFade = (t: number) => Math.sin(Math.PI * t / 2);
export const smogScale = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
