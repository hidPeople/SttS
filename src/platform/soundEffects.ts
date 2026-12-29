import { repeatVolume } from '../models/presentationMath.mjs';
import { SE_FILES, SE_MIX, type IntentLoop, type SoundCue, type SoundEffect, type SoundTake } from '../data/soundEffects';
import { prepareIntentLoop, startIntentLoop } from './intentSoundLoop';
import { audioGain, USER_SETTINGS } from '../models/userSettings';

const layers = (take: SoundTake) => typeof take === 'string' ? [{ sound: take }] : take;
// Shared only by consecutive enemy actions in one turn using the same choices array.
export type IntentSoundHistory = { choices: readonly SoundTake[]; lastIndex?: number };
type SyncedPlayback = { file?: string; rate: number; offset: number };
type Schedule = (delayMs: number, callback: () => void) => { remove(): void };

/** The BGM host owns the context, including browser unlock and pause on blur. */
export class SoundEffects {
  private readonly buffers = new Map<string, Promise<AudioBuffer | undefined>>();
  private readonly last = new Map<string, number>();
  private pendingPlays = 0;
  private generation = 0;
  private exclusive = false;
  private readonly sources = new Set<AudioBufferSourceNode>();
  private playingUntil = 0;
  private readonly activeLoops = new Set<() => void>();
  private readonly output: GainNode;
  private readonly unsubscribe: () => void;

  constructor(private context: AudioContext, private urls: Record<string, string>) {
    this.output = context.createGain();
    this.output.connect(context.destination);
    const refresh = () => { this.output.gain.value = audioGain(USER_SETTINGS.value.audio, 'se'); };
    refresh();
    this.unsubscribe = USER_SETTINGS.subscribe(refresh);
    // Decode the ignition cue alongside the title artwork, before the first frame.
    for (const key of ['titleNeon', 'newGameStroke', 'hover', 'confirm', 'back', 'menu'] as const) void this.buffer(key);
  }

  private buffer(key: SoundEffect, loop?: IntentLoop, selected?: string): Promise<AudioBuffer | undefined> {
    const files = SE_FILES[key];
    const name = selected ?? (typeof files === 'string' ? files : files[Math.floor(Math.random() * files.length)]);
    const cacheKey = loop ? key + ':loop:' + name : name;
    let pending = this.buffers.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        const url = this.urls[name];
        if (!url) throw new Error('Missing SE asset: ' + name);
        const response = await fetch(url);
        if (!response.ok) throw new Error(name + ': HTTP ' + response.status);
        const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
        if (loop) prepareIntentLoop(buffer, loop);
        return buffer;
      })().catch(error => {
        console.warn('SE playback failed', name, error);
        this.buffers.delete(cacheKey);
        return undefined;
      });
      this.buffers.set(cacheKey, pending);
    }
    return pending;
  }

  prepare(take: SoundTake): void {
    if (!this.output.gain.value) return;
    for (const { sound } of layers(take)) {
      for (const file of [SE_FILES[sound]].flat()) void this.buffer(sound, undefined, file);
    }
  }

  private track(source: AudioBufferSourceNode, level: GainNode, signal?: AbortSignal): void {
    const stop = () => {
      if (!this.sources.has(source)) return;
      const at = this.context.currentTime;
      level.gain.setValueAtTime(level.gain.value, at);
      level.gain.linearRampToValueAtTime(0, at + 0.005);
      source.stop(at + 0.005);
    };
    this.sources.add(source);
    signal?.addEventListener('abort', stop, { once: true });
    source.onended = () => {
      signal?.removeEventListener('abort', stop);
      this.sources.delete(source);
      source.disconnect();
      level.disconnect();
    };
  }

  /** Cancel audible and scheduled layers, including any still decoding or fading. */
  beginExclusive(cue: SoundCue): () => void {
    const generation = ++this.generation;
    for (const stop of this.activeLoops) stop();
    for (const source of this.sources) source.stop();
    this.sources.clear();
    this.last.clear();
    this.playingUntil = this.pendingPlays = 0;
    this.exclusive = false;
    void this.play(cue);
    this.exclusive = true;
    return () => {
      if (generation === this.generation) this.exclusive = false;
    };
  }

  loopIntent(key: SoundEffect, loop: IntentLoop): () => void {
    const ctx = this.context;
    let stopped = false;
    let fade: ((at: number) => void) | undefined;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      this.activeLoops.delete(stop);
      fade?.(ctx.currentTime);
    };
    if (!this.exclusive && ctx.state === 'running' && this.output.gain.value) {
      this.activeLoops.add(stop);
      void this.buffer(key, loop).then(buffer => {
        if (!buffer || stopped) return;
        const source = ctx.createBufferSource();
        const level = ctx.createGain();
        source.buffer = buffer;
        level.gain.value = SE_MIX[key]?.gain ?? 1;
        source.connect(level).connect(this.output);
        this.track(source, level);
        fade = startIntentLoop(source, level, loop, ctx.currentTime);
      });
    }
    return stop;
  }

  get playing(): boolean {
    return this.context.state === 'running' && this.output.gain.value > 0 &&
      (this.pendingPlays > 0 || this.activeLoops.size > 0 || this.context.currentTime < this.playingUntil);
  }

  async play(cue: SoundCue, gain = 1, signal?: AbortSignal, history?: IntentSoundHistory, stopOnAbort = false, sync?: SyncedPlayback): Promise<number | undefined> {
    const ctx = this.context;
    if (signal?.aborted || this.exclusive || ctx.state !== 'running' || !this.output.gain.value) return;
    const generation = this.generation;
    let take: SoundTake | undefined;
    let index: number | undefined;
    if (typeof cue === 'object' && 'choices' in cue) {
      const { choices } = cue;
      const skip = choices.length > 1 && history?.choices === choices ? history.lastIndex : undefined;
      // Draw once from the remaining slots, skipping the last audible combination.
      index = Math.floor(Math.random() * (choices.length - (skip === undefined ? 0 : 1)));
      if (skip !== undefined && index >= skip) index++;
      take = choices[index];
    } else take = cue;
    if (!take) return;
    const parts = layers(take);
    if (!parts.length) return;
    const key = parts[0].sound;
    const mix = SE_MIX[key];
    if (!sync && mix?.orgasmOnly && !USER_SETTINGS.value.audio.orgasmSe) return;
    const group = mix?.group ?? key;
    const at = ctx.currentTime;
    const elapsed = (at - (this.last.get(group) ?? -Infinity)) * 1000;
    // Coalesce same-frame events, but keep intentional layers on one shared clock.
    const repeat = sync ? 1 : repeatVolume(mix, elapsed);
    if (repeat === undefined) return;
    if (!sync) this.last.set(group, at);
    this.pendingPlays++;
    let buffers: (AudioBuffer | undefined)[];
    try {
      buffers = await Promise.all(parts.map(layer => this.buffer(layer.sound, undefined, sync?.file)));
    } finally {
      if (generation === this.generation) this.pendingPlays--;
    }
    const now = ctx.currentTime;
    if (generation !== this.generation || signal?.aborted || ctx.state !== 'running' || (!sync && now - at > 0.18) || !this.output.gain.value) return;
    let durationMs = 0;
    parts.forEach((layer, i) => {
      const buffer = buffers[i];
      if (!buffer) return;
      const rate = sync?.rate ?? 1;
      const offset = sync ? (sync.offset / 1000 + (now - at)) * rate : 0;
      const delay = (layer.delayMs ?? 0) / 1000;
      const skip = Math.max(0,offset-delay);
      const start = now + Math.max(0,delay-offset) / rate;
      const limit = Math.min(buffer.duration, (layer.durationMs ?? Infinity) / 1000);
      if (skip >= limit) return;
      const duration = (limit-skip) / rate;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (sync) source.playbackRate.value = rate;
      const level = ctx.createGain();
      level.gain.value = gain * repeat * (SE_MIX[layer.sound]?.gain ?? 1) * (layer.gain ?? 1);
      source.connect(level).connect(this.output);
      this.track(source, level, stopOnAbort ? signal : undefined);
      if (limit < buffer.duration) {
        level.gain.setValueAtTime(level.gain.value, start + Math.max(0, duration - 0.08));
        level.gain.linearRampToValueAtTime(0, start + duration);
        source.start(start, skip, limit-skip);
      } else if (skip) source.start(start, skip);
      else source.start(start);
      durationMs = Math.max(durationMs, Math.max(0,delay-offset) * 1000 / rate + duration * 1000);
    });
    if (durationMs > 0) {
      this.playingUntil = Math.max(this.playingUntil, now + durationMs / 1000);
      if (history && index !== undefined) history.lastIndex = index;
    }
    return durationMs;
  }

  repeat(cue: SoundCue, schedule: Schedule, history?: IntentSoundHistory): () => void {
    const generation = this.generation;
    const controller = new AbortController();
    let timer: ReturnType<Schedule> | undefined;
    const next = async () => {
      timer = undefined;
      if (generation !== this.generation || controller.signal.aborted) return;
      const duration = await this.play(cue, 1, controller.signal, history);
      if (generation !== this.generation || !duration || controller.signal.aborted) return;
      // From 2/3 overlap to 1/3 silence, measured across the whole take.
      timer = schedule(duration * (1 / 3 + Math.random()), next);
    };
    void next();
    return () => {
      controller.abort();
      timer?.remove();
      timer = undefined;
    };
  }

  dispose(): void {
    this.generation++;
    for (const stop of this.activeLoops) stop();
    this.sources.clear();
    this.unsubscribe();
    this.output.disconnect();
    this.buffers.clear();
  }
}

let player: SoundEffects | undefined;

export function installSoundEffects(context: AudioContext): () => void {
  const files = import.meta.glob('../../assets/se/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
  player = new SoundEffects(context, Object.fromEntries(Object.entries(files).map(([path, url]) =>
    [path.split('/').pop()!.slice(0, -4), url])));
  return () => { player?.dispose(); player = undefined; };
}

export function isSePlaying(): boolean {
  return player?.playing ?? false;
}

export function beginExclusiveSe(cue: SoundCue): (() => void) | undefined {
  return player?.beginExclusive(cue);
}

export function playSe(cue?: SoundCue, gain = 1, history?: IntentSoundHistory, signal?: AbortSignal): void {
  if (cue) void player?.play(cue, gain, signal, history, !!signal);
}

export function prepareSe(take: SoundTake): void {
  player?.prepare(take);
}

/** Only paired animation cues use elapsed media time to compensate for decoding. */
export function playSyncedSe(take: SoundTake, sync: SyncedPlayback, signal: AbortSignal): void {
  void player?.play(take, 1, signal, undefined, true, sync);
}

/** Cancel both a pending decode and an already audible short UI cue. */
export function playInterruptibleSe(key: SoundEffect): () => void {
  const controller = new AbortController();
  void player?.play(key, 1, controller.signal, undefined, true);
  return () => controller.abort();
}

export function loopIntentSe(key: SoundEffect, loop: IntentLoop): (() => void) | undefined {
  return player?.loopIntent(key, loop);
}

export function repeatSe(cue: SoundCue, schedule: Schedule, history?: IntentSoundHistory): (() => void) | undefined {
  return player?.repeat(cue, schedule, history);
}
