import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ffmpeg, projectRoot, voiceCache, writeOnce } from './voice-media.mjs';
import { EP_HEART_EFFECT } from '../src/data/epPresentation';
import {
  extraPeakCycle, peakRiseTail, ORGASM_BASE_FLASH_COUNT, ORGASM_FLASH_CYCLE_DURATION,
  PEAK_RISE_DURATION, type PeakCut,
} from '../src/models/peakTiming';
import {
  VoiceVibration, LEVEL_HOP, MOTION_STEP, LAUNCH, LIFT_UP, LIFT_DOWN, QUIET, type VoiceMotion,
} from '../src/models/voiceMotion';

const delay = EP_HEART_EFFECT.travelDuration;
const samplesPerMs = 16;
const version = createHash('sha256');
for (const file of ['scripts/voice-motion.ts', 'src/models/voiceMotion.ts', 'src/models/peakTiming.ts']) {
  version.update(fs.readFileSync(path.join(projectRoot, file)));
}
const revision = version.digest('hex');

// Only the compact, normalized envelope is shipped. The PCM lives for one track
// on a cache miss and is never decoded by the game for portrait animation.
export function attachMotion(file: string, sha: string, cuts: PeakCut[]) {
  const stat = fs.statSync(file);
  const key = createHash('sha256').update(JSON.stringify([
    revision, delay, file, sha, stat.size, stat.mtimeMs, cuts,
  ])).digest('hex').slice(0, 24);
  const target = path.join(voiceCache, 'motion', key + '.json');
  if (!fs.existsSync(target)) {
    const buffer = ffmpeg(['-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', 'pipe:1'],
      undefined, 64 * 1024 * 1024);
    const pcm = new Float32Array(buffer.buffer, buffer.byteOffset, buffer.length / 4);
    const data = cuts.map((cut, i) => prepare(pcm, cut, path.basename(file), i));
    writeOnce(target, JSON.stringify(data));
  }
  const data = JSON.parse(fs.readFileSync(target, 'utf8'));
  cuts.forEach((cut, i) => { if (data[i]) cut.motion = data[i]; });
}

function prepare(pcm: Float32Array, {start, end, climax}: PeakCut, file: string, i: number) {
  if (!climax || start >= end || climax.start < start || climax.end > end) return;
  const rms = [];
  let max = 0;
  for (let t = start; t <= end; t += LEVEL_HOP) {
    const a = Math.max(start, t - 20) * samplesPerMs;
    const b = Math.min(pcm.length, Math.min(end, t + 20) * samplesPerMs);
    let energy = 0;
    for (let j = a; j < b; j++) energy += pcm[j] * pcm[j];
    const value = Math.sqrt(energy / Math.max(1, b - a));
    max = Math.max(max, value);
    rms.push(value);
  }
  if (!max) return;
  const level = Buffer.from(rms.map(x => Math.round(255 * x / max)));
  const half = PEAK_RISE_DURATION / 2;
  const lead = climax.start - start;
  const tail = peakRiseTail(half, lead - half, delay);
  const begin = delay + half + tail.duration;
  const cycle = ORGASM_FLASH_CYCLE_DURATION;
  let finish = begin + ORGASM_BASE_FLASH_COUNT * cycle;
  for (let n = 1; ; n++) {
    const extra = extraPeakCycle(n, cycle, {
      start: lead - finish + delay, end: climax.end - start - finish + delay,
    }, delay);
    if (!extra) break;
    finish += extra;
  }
  const motion: VoiceMotion = {
    seed: (file.charCodeAt(1) * 10517 + start * 139 + i * 39031 + 11) >>> 0,
    wave: level.toString('base64'), threshold: 10,
    lifts: tail.extra >= LIFT_UP + LIFT_DOWN + QUIET ? findLifts(level, delay + half, Math.min(begin, lead)) : [],
  };
  motion.threshold = threshold(motion, begin, finish, end - start);
  return motion;
}

function findLifts(level: Uint8Array, secondHalf: number, end: number) {
  const start = secondHalf + .3 * (end - secondHalf);
  const candidates = [];
  for (let k = Math.ceil(start / LEVEL_HOP); k * LEVEL_HOP + LIFT_DOWN + QUIET <= end; k++) {
    const peak = level[k];
    if (peak <= level[k - 1] || peak < level[k + 1]) continue;
    let left = peak, right = peak;
    for (let q = 1; q * LEVEL_HOP <= 150; q++) {
      left = Math.min(left, level[k - q]);
      if ((k + q) * LEVEL_HOP < end) right = Math.min(right, level[k + q]);
    }
    const prominence = peak - Math.max(left, right);
    if (prominence > 0) candidates.push({at: k * LEVEL_HOP, prominence});
  }
  // Keep separate syllables. Split the ranked list at its largest drop in prominence.
  const ranked: typeof candidates = [];
  for (const c of candidates.sort((a, b) => b.prominence - a.prominence)) {
    if (ranked.every(r => Math.abs(r.at - c.at) >= 135)) ranked.push(c);
  }
  let count = 0, gap = 0;
  ranked.forEach((r, i) => {
    const diff = r.prominence - (ranked[i + 1]?.prominence ?? 0);
    if (diff > gap) { gap = diff; count = i + 1; }
  });
  return ranked.slice(0, Math.min(count, 3)).map(r => ({
    at: r.at, height: 4.6 * Math.sqrt(r.prominence / 255),
  })).sort((a, b) => a.at - b.at);
}

// Require at least 10% of the predicted flash time at or below neutral.
// Exclude launch and silence after playback. Interpolate zero crossings.
function threshold(motion: VoiceMotion, begin: number, finish: number, duration: number) {
  const from = begin + LAUNCH, to = Math.min(duration, finish);
  function enough(percent: number) {
    motion.threshold = percent;
    const sim = new VoiceVibration(motion, begin);
    let ms = 0;
    for (let t = Math.floor(from / MOTION_STEP) * MOTION_STEP; t < to; t += MOTION_STEP) {
      const a = Math.max(t, from), b = Math.min(t + MOTION_STEP, to);
      const u = sim.sample(t);
      // The first frame after the flashes holds the last position before settling.
      const v = t + MOTION_STEP >= finish ? u : sim.sample(t + MOTION_STEP);
      if (u >= 0 && v >= 0) ms += b - a;
      else if (u >= 0 || v >= 0) {
        const crossing = t + MOTION_STEP * u / (u - v);
        ms += u >= 0 ? Math.max(0, Math.min(b, crossing) - a) : Math.max(0, b - Math.max(a, crossing));
      }
    }
    return ms >= .1 * (finish - begin);
  }
  if (enough(10)) return 10;
  let lo = 10, hi = 100;
  while (hi - lo > 1) {
    const mid = Math.floor((hi + lo) / 2);
    if (enough(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}
