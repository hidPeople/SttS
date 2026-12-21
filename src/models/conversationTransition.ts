import { SMOG_DEFAULTS, SMOG_LAYERS, type ConversationSmogSettings, CONVERSATION_TRANSITIONS as STYLE, type ConversationBackgroundTransition, type ConversationHeartbeat, type ConversationMotion, type ConversationTint } from '../data/conversationTransitions';

export function backgroundTransitionSettings(config: ConversationBackgroundTransition, style = STYLE) {
  const duration = config.type === 'cut' ? 0 : Math.max(0, config.duration ?? style.durations[config.type]);
  const delayMs = Math.max(0, config.delayMs ?? 0);
  const shakeStartMs = Math.max(0, config.shakeStartMs ?? 0);
  const shakeDurationMs = Math.max(0, config.shakeDurationMs ?? 0);
  return {
    type: config.type, duration, shakeStartMs, shakeDurationMs,
    ...(delayMs ? {delayMs} : {}),
    totalDuration: Math.max(delayMs + duration, shakeDurationMs ? shakeStartMs + shakeDurationMs : 0),
    ...(config.textDelayMs == null ? {} : { textDelayMs: Math.max(0, config.textDelayMs) }),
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
  const time = elapsed - (options.delayMs ?? 0);
  const p = time < 0 ? 0 : duration ? Math.min(1, time / duration) : 1;
  const y = shakeDurationMs ? backgroundShakeY((elapsed - shakeStartMs) / shakeDurationMs, style, pattern) : 0;
  const edge = width * Math.cos(p * Math.PI / 2);
  return { p, x: pattern === 'horizontal' ? y : 0, y: pattern === 'horizontal' ? 0 : y, edge, foldAlpha: Math.sin(p * Math.PI) * style.pageFoldAlpha };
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

const clamp = (p: number) => Math.max(0, Math.min(1, p));
const ease = (p: number) => clamp(p) ** 2 * (3 - 2 * clamp(p));

/** 120 ms darkening, one counter-clockwise sweep, 100 ms stopped fade at default duration. */
export function rewindFrame(p: number) {
  const sweep = clamp((1950 * p - 120) / 1730);
  return { angle: -Math.PI * 2 * sweep, sweep, dim: clamp(p * 1950 / 120),
    opacity: clamp((1950 * p - 120) / 100) * clamp((1950 - 1950 * p) / 100) };
}

export function faintFrame(p: number) {
  const swapped = p >= .72;
  return { swapped, blur: 10 * (swapped ? 1 - ease((p - .72) / .28) : ease(p / .72)),
    dark: swapped ? 1 - ease((p - .72) / .28) : ease((p - .21) / .51) };
}

type PageFx = {heartbeat?: ConversationHeartbeat; pageMotion?: ConversationMotion; pageFlash?: ConversationTint};
type FlashStyle = {damageColor:number; orgasmColor:number; damageFlashCount:number; damageCycleDuration:number; tintRatio:number; maxTintDuration:number};
export function pageTiming(page: PageFx, flash: FlashStyle) {
  const {heartbeat:h, pageFlash:f, pageMotion:m} = page;
  const cycle = Math.max(1, f?.cycleMs ?? (f?.type === 'damage' ? flash.damageCycleDuration : 160));
  const beatMs = Math.max(1,h?.cycleMs ?? 880);
  return {
    cycle, beatMs,
    pulse: h ? beatMs * Math.max(0,Math.floor(h.count ?? 1)) : 0,
    flash: f ? cycle * Math.max(1,Math.floor(f.count ?? (f.type === 'damage' ? flash.damageFlashCount : 5))) : 0,
    motion: m ? Math.max(0,m.durationMs ?? (m.pattern === 'breath' ? 600 : 0)) : 0,
  };
}

// Audio and image use the same page clock. Sampling any frame (including a seek)
// gives the same file, even when earlier cycles were skipped.
export function heartbeatCue(h: ConversationHeartbeat, ms: number, seed: number, files: readonly string[]) {
  const cycle = Math.max(1, h.cycleMs ?? 880);
  const elapsed = ms - (h.delayMs ?? 0);
  const index = Math.floor(elapsed / cycle);
  if (index < 0 || (h.count !== 0 && index >= (h.count ?? 1))) return;
  let hash = Math.imul(seed + index, 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  const fixed = h.intervalMs && files.find(name => name.endsWith('-' + h.intervalMs));
  const file = fixed || files[Math.floor(((hash ^ (hash >>> 16)) >>> 0) / 4294967296 * files.length)];
  // sigil-smooth-160/180/200 encode the actual second impact, in milliseconds.
  const gap = Number(file?.match(/-(\d+)$/)?.[1]) || h.intervalMs || 180;
  const rate = Math.max(1, (gap + 150) / cycle);
  return { index, file, rate, secondMs: gap / rate, offset: elapsed - index * cycle };
}

export function rewindCue(config: ConversationBackgroundTransition | undefined,
  options: ReturnType<typeof backgroundTransitionSettings>) {
  if (options.type !== 'rewind' || !options.duration || config?.rewindSound === false) return;
  return { delay: options.delayMs ?? 0, rate: 1950 / options.duration };
}

// Keep a random trajectory stable during replay, scrubbing and different frame rates.
export function pageFrame(page: PageFx, ms: number, flash: FlashStyle, seed: number, files: readonly string[] = []) {
  const {heartbeat:h,pageMotion:m,pageFlash:f}=page;
  const timing=pageTiming(page,flash);
  const ft=ms-(f?.delayMs??0), mt=ms-(m?.delayMs??0);
  const pulse=h && heartbeatCue(h,ms,seed,files);
  let power=0;
  if(pulse){
    const beat=(at:number,fall:number)=>{
      const t=(pulse.offset-at)*pulse.rate;
      return ease(t/18)*(1-ease((t-18)/fall));
    };
    power=beat(0,pulse.secondMs*pulse.rate-18)+.62*beat(pulse.secondMs,
      Math.min(380,(timing.beatMs-pulse.secondMs)*pulse.rate-18));
  }
  const tintMs=Math.min(timing.cycle*Math.min(.9,Math.max(.05,flash.tintRatio)),Math.max(0,flash.maxTintDuration));
  const color=f && ft>=0 && ft<timing.flash && ft%timing.cycle<tintMs ? f.type==='damage'?flash.damageColor:flash.orgasmColor : undefined;
  let x=0,y=0;
  if(m && mt>=0 && (!timing.motion || mt<timing.motion)){
    const rand=(i:number)=>{
      let n=Math.imul(seed+i,0x45d9f3b);
      n=Math.imul(n^(n>>>16),0x45d9f3b);
      return ((n^(n>>>16))>>>0)/4294967296;
    };
    if(m.pattern==='breath') y=8*(1-Math.cos(2*Math.PI*mt/(timing.motion||600)));
    else if(m.pattern==='thrust'){
      const i=Math.floor(mt/440)*4, u=mt%440, start=rand(i)*105, peak=start+50+36*rand(i+1);
      const force=ease((u-start)/(peak-start))*(1-ease((u-peak)/(155+85*rand(i+2))));
      x=(rand(i+3)*2-1)*15*force;
      y=-(12+10*rand(i+1))*force;
    }else{
      const i=Math.floor(mt/810)*8, u=mt%810, up=45+rand(i)*15, hold=385+rand(i+1)*195;
      const high=ease(u/up)*(1-ease((u-hold)/125));
      const tremble=Math.max(0,Math.sin((u-up)*Math.PI/(29+9*rand(i+2))))**2;
      const rest=u<up+32 || (u>218+48*rand(i+3)&&u<300+65*rand(i+4));
      y=(-8+(rest?0:(1+1.5*rand(i+5))*tremble))*high
        +(6+Math.sin(u*.09)*1.7)*ease((u-hold)/125)*(1-ease((u-735)/75));
    }
    const gain=(m.strength??1)*(timing.motion?ease((timing.motion-mt)/75):1);
    x*=gain;y*=gain;
  }
  return {x,y,color,power,pulse,scale:1+power*((h?.zoom??1.06)-1),blur:power*(h?.blur??2.4),
    jitter:power*power*Math.sin((ms-(h?.delayMs??0))*.14)*1.4};
}

export const pulseColors = { dark:'#10091f',red:'#a60925',pink:'#ed378e',white:'#ffffff',none:'transparent' };
export function paintPulse(ctx: CanvasRenderingContext2D, w:number,h:number,kind: keyof typeof pulseColors) {
  ctx.save();ctx.scale(w,h);
  const g=ctx.createRadialGradient(.5,.5,.22,.5,.5,.71);
  g.addColorStop(0,'transparent');g.addColorStop(1,pulseColors[kind]);
  ctx.fillStyle=g;ctx.fillRect(0,0,1,1);ctx.restore();
}
