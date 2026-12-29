/** Times are relative to the beginning of the selected cut, in milliseconds. */
export interface VoiceMotion {
  wave: string;
  threshold: number;
  seed: number;
  lifts: { at: number; height: number }[];
}
export interface MotionPlayback {
  stream: object;
  motion: VoiceMotion;
  elapsed: number;
}

export const SINK = 10, CEILING = -8;
export const LEVEL_HOP = 10, MOTION_STEP = 5, LAUNCH = 55;
export const LIFT_UP = 35, LIFT_DOWN = 60, QUIET = 20;
export function smooth(p: number) {
  const t = Math.min(1, Math.max(0, p));
  return t * t * (3 - 2 * t);
}

export function liftOffset({motion, elapsed}: MotionPlayback) {
  for (const {at, height} of motion.lifts) {
    const dt = elapsed - at;
    if (dt >= -LIFT_UP && dt <= LIFT_DOWN) {
      return height * (1 - smooth(Math.abs(dt) / (dt < 0 ? LIFT_UP : LIFT_DOWN)));
    }
  }
  return 0;
}

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const decoded = new WeakMap<VoiceMotion, Uint8Array>();
function levels(motion: VoiceMotion) {
  let wave = decoded.get(motion);
  if (!wave) {
    wave = Uint8Array.from(atob(motion.wave), c => c.charCodeAt(0));
    decoded.set(motion, wave);
  }
  return wave;
}

/** Shared by the offline threshold search and the live, audio-clocked portrait.
 * Separate random sequences keep the lower beats independent of ceiling contact. */
export class VoiceVibration {
  private readonly random: () => number;
  private readonly upper: () => number;
  private readonly wave: Uint8Array;
  private center: number;
  private y: number;
  private next: number;
  private beat: number;
  private beatMs = 0;
  private height = 0;
  private pinned = false;
  private rebound = 0;
  private period = 0;
  private amplitude = 0;

  constructor(private motion: VoiceMotion, private begin: number, private from = SINK) {
    this.random = randomFrom(motion.seed ^ 0x91292);
    this.upper = randomFrom(motion.seed ^ 0xe5914);
    this.wave = levels(motion);
    this.center = this.y = from;
    this.next = Math.ceil(begin / MOTION_STEP) * MOTION_STEP;
    this.beat = begin;
  }

  sample(elapsed: number) {
    while (this.next <= elapsed) {
      this.y = this.advance(this.next);
      this.next += MOTION_STEP;
    }
    return this.y;
  }

  private advance(t: number) {
    if (t >= this.beat + this.beatMs) {
      this.beat += this.beatMs;
      this.beatMs = 62 + this.random() * 36;
      this.height = 1 + this.random() * 1.5;
    }
    const k = Math.floor(t / LEVEL_HOP), f = t / LEVEL_HOP - k;
    const a = this.wave[k] ?? 0, b = this.wave[k + 1] ?? a;
    const power = Math.min(1, ((a * (1 - f) + b * f) / 255) / (this.motion.threshold / 100));
    const target = CEILING + 14 * (1 - power);
    const age = t - this.begin;
    if (age < LAUNCH) this.center = this.from + (target - this.from) * (age / LAUNCH) ** 2;
    else this.center += (target - this.center) * (1 - Math.exp(-MOTION_STEP / (target < this.center ? 21 : 53)));

    const tap = Math.sin(Math.PI * (t - this.beat) / this.beatMs) ** 2;
    const gap = this.center - CEILING;
    const slack = Math.max(0, Math.min(1, gap / 14));
    const offset = this.height * tap * (1 - slack) + (2.5 + this.height * .6) * (2 * tap - 1) * slack;
    let y = this.center + offset * smooth(age / 60);
    if (!this.pinned && gap <= .35) {
      this.pinned = true;
      this.rebound = t + 24 + 24 * this.upper();
      this.nextRebound();
    }
    if (gap >= 2.5) this.pinned = false;
    if (this.pinned) {
      if (t >= this.rebound + this.period) {
        this.rebound += this.period + (this.upper() < .35 ? 25 + 55 * this.upper() : 0);
        this.nextRebound();
      }
      const contact = CEILING + (t <= this.rebound ? 0 :
        this.amplitude * Math.sin(Math.PI * (t - this.rebound) / this.period) ** 2);
      y = contact + (y - contact) * smooth((gap - .35) / (2.5 - .35));
    }
    return Math.min(SINK, Math.max(CEILING, y));
  }

  private nextRebound() {
    this.period = 54 + 30 * this.upper();
    this.amplitude = 1 + 1.5 * this.upper();
  }
}
