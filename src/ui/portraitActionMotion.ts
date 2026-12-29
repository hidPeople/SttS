import type Phaser from 'phaser';
import type { RibbonHud } from './ribbonHud';

import {
  CEILING, SINK, smooth, liftOffset, LIFT_UP, LIFT_DOWN, QUIET, VoiceVibration, type MotionPlayback,
} from '../models/voiceMotion';

const SWAY_MS = 720;

/** Local offsets only. The portrait, its crossfade and overlays share this parent. */
export class PortraitActionMotion {
  private sway = SWAY_MS;
  private phase: 'idle' | 'rise' | 'flash' | 'settle' = 'idle';
  private elapsed = 0;
  private from = 0;
  private to = 0;
  private segmentMs = 0;
  private segmentStart = 0;
  private upper = true;
  private beats = 0;
  private rest = 0;
  private rising = false;
  private vibration?: VoiceVibration;
  private stream?: object;

  constructor(private layer: Phaser.GameObjects.Container,
    private peak: () => RibbonHud['presentedPeak'], private random = Math.random,
    private voice: () => MotionPlayback | undefined = () => undefined,
    private wait: () => number = () => 0) {
    const events = layer.scene.events;
    events.on('postupdate', this.update, this);
    layer.once('destroy', () => events.off('postupdate', this.update, this));
  }

  get inPeak(): boolean { return this.phase !== 'idle'; }

  cardPlayed(id: string): void {
    if (id === 'seduction') this.sway = 0;
  }

  private update(_time: number, delta: number): void {
    const peak = this.peak();
    if (peak === undefined && !this.inPeak && this.sway >= SWAY_MS) return;
    this.sway = Math.min(SWAY_MS, this.sway + delta);
    const t = this.sway / SWAY_MS;
    const x = t === 1 ? 0 : 11 * Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t);
    const y = this.vertical(peak, delta);
    if (this.layer.x !== x || this.layer.y !== y) this.layer.setPosition(x, y);
  }

  private vertical(peak: RibbonHud['presentedPeak'], delta: number): number {
    this.elapsed += delta;
    if (peak !== 'flash') {
      this.stream = undefined;
      this.vibration = undefined;
    }
    if (typeof peak === 'number') {
      if (this.phase !== 'rise') {
        this.phase = 'rise';
        this.from = this.layer.y;
        this.elapsed = 0;
      }
      // The resistance pass may reverse the fill. Keep sinking, then hold still.
      const shake = 3.5 * Math.sin(this.elapsed * 2 * Math.PI / 86) * (1 - smooth(peak / .78));
      const playback = this.wait() >= LIFT_UP + LIFT_DOWN + QUIET ? this.voice() : undefined;
      return this.from + (SINK - this.from) * smooth(peak / .84) + shake - (playback ? liftOffset(playback) : 0);
    }
    if (peak === 'flash') {
      const playback = this.voice();
      if (playback) {
        if (!this.vibration || playback.stream !== this.stream) {
          this.stream = playback.stream;
          this.vibration = new VoiceVibration(playback.motion, playback.elapsed, this.layer.y);
        }
        this.phase = 'flash';
        return this.vibration.sample(playback.elapsed);
      }
      // On mute or clip end, resume free motion from the current position.
      if (this.phase !== 'flash' || this.vibration) {
        this.stream = undefined;
        this.vibration = undefined;
        this.phase = 'flash';
        this.elapsed = this.segmentStart = 0;
        this.to = this.layer.y;
        this.upper = false;
        this.beats = this.rest = 0;
        this.nextSegment();
      }
      while (this.elapsed >= this.segmentStart + this.segmentMs) {
        this.segmentStart += this.segmentMs;
        this.nextSegment();
      }
      const t = (this.elapsed - this.segmentStart) / this.segmentMs;
      // Keep momentum until contact, then stop abruptly at the upper limit.
      return this.from + (this.to - this.from) * (this.rising ? t * t : smooth(t));
    }
    if (this.phase === 'idle') return 0;
    if (this.phase !== 'settle') {
      this.phase = 'settle';
      this.from = this.layer.y;
      this.elapsed = 0;
    }
    if (this.elapsed >= 130) {
      this.phase = 'idle';
      return 0;
    }
    return this.from * (1 - smooth(this.elapsed / 130));
  }

  // Build short runs of uneven half-beats. Extended flashes keep the current
  // run going instead of restarting the same initial jump at each blink.
  private nextSegment(): void {
    this.from = this.to;
    this.rising = false;
    if (this.rest > 0) {
      this.segmentMs = this.rest;
      this.rest = 0;
    } else if (this.beats > 0) {
      const away = this.beats-- % 2 === 0;
      if (this.upper) {
        // Small one-sided rebounds, with intermittent stillness against the ceiling.
        this.to = away ? CEILING + 1 + 1.5 * this.random() : CEILING;
        this.segmentMs = 27 + 15 * this.random();
        if (!away && this.beats && this.random() < .35) this.rest = 25 + 55 * this.random();
      } else {
        this.to = 5 + (away ? -1 : 1) * (1 + 1.5 * this.random());
        this.segmentMs = 28 + 16 * this.random();
      }
    } else {
      this.upper = !this.upper;
      this.rising = this.upper;
      if (this.upper) {
        this.to = CEILING;
        this.segmentMs = 42 + 16 * this.random();
        this.rest = 24 + 24 * this.random();
        this.beats = 2 * (5 + Math.floor(3 * this.random()));
      } else {
        this.to = 6 + this.random();
        this.segmentMs = 95 + 50 * this.random();
        this.beats = 2 * (1 + Math.floor(2 * this.random()));
        if (this.segmentStart >= 720 && this.random() < .65) this.rest = 70 + 140 * this.random();
      }
    }
  }
}
