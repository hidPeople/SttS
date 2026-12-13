/** All times are in ms. Only presentation uses these values. */
export const PEAK_TIMING = {
  preferredLead: 800,
  resistanceInitial: 400,
  extraCycles: 6,
  cycleIncrement: 16,
};

export type PeakPhase = 'first' | 'repeat' | 'last';
type Interval = { start: number; end: number };
export type PeakCut = Interval & { climax?: Interval };

// Different introductions to the exact same recording share a single lottery entry.
export function peakGroups(cuts: readonly PeakCut[], phase: PeakPhase, previous?: Interval) {
  const groups = new Map<string, PeakCut[]>();
  for (const cut of cuts) {
    const core = cut.climax ?? cut;
    if (previous && previous.start === core.start && previous.end === core.end) continue;
    const key = core.start + ':' + core.end;
    const group = groups.get(key) ?? [];
    group.push(cut);
    groups.set(key, group);
  }
  const all = [...groups.values()];
  if (phase === 'last') return all;
  const preferred = all.map(group => group.filter(cut => {
    if (!cut.climax) return false;
    const lead = cut.climax.start - cut.start;
    return phase === 'first' ? lead >= PEAK_TIMING.preferredLead : lead <= PEAK_TIMING.preferredLead;
  })).filter(group => group.length);
  return preferred.length ? preferred : all;
}

function resistanceLimit(initial: number) {
  let total = 0;
  for (let step = initial; step > 0; step = Math.floor(step / 20) * 10) total += step;
  return total;
}

/** Called halfway through the rise, after the stream has had time to start.
 * The ribbon is already delayed by the flight of the hearts. */
export function peakRiseTail(remaining: number, untilCore: number, displayDelay: number) {
  const extra = Math.min(resistanceLimit(PEAK_TIMING.resistanceInitial),
    Math.max(0, untilCore - displayDelay - remaining));
  const duration = remaining + extra;
  const slow = extra / duration;
  // A lead of only a few milliseconds must not cause a visible jump.
  const resistance = Math.min(1, extra / (remaining / 2));
  const ease = (t: number) => {
    const ordinary = (Math.sin((1 + t) * Math.PI / 4) - Math.SQRT1_2) / (1 - Math.SQRT1_2);
    if (resistance === 0) return ordinary;
    let progress: number;
    if (t < slow) {
      const x = t / slow;
      progress = .38 * (.55 * (1 - (1 - x) ** 3) + .45 * x ** 3);
    } else {
      const x = (t - slow) / (1 - slow);
      progress = .38 + .62 * Math.sin(x * Math.PI / 2);
    }
    return ordinary + (progress - ordinary) * resistance;
  };
  return { duration, ease };
}

export function extraPeakCycle(index: number, base: number, core: {start:number; end:number} | undefined, delay: number) {
  if (!core || core.start > delay || core.end <= delay || index > PEAK_TIMING.extraCycles) return 0;
  return base + index * PEAK_TIMING.cycleIncrement;
}
