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

export function backgroundShakeY(phase: number, style = STYLE) {
  if (phase <= 0 || phase >= 1) return 0;
  const frames = style.shakeFrames;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    if (phase > b.at || b.at <= a.at) continue;
    const t = Math.max(0, (phase - a.at) / (b.at - a.at));
    return a.y + (b.y - a.y) * t * t * (3 - 2 * t);
  }
  return 0;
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
