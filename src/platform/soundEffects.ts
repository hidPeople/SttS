import { SE_FILES, SE_MIX, type SoundCue, type SoundEffect, type SoundTake } from '../data/soundEffects';
import { audioGain, USER_SETTINGS } from '../models/userSettings';

const layers = (take: SoundTake) => typeof take === 'string' ? [{ sound: take }] : take;
type Schedule = (delayMs: number, callback: () => void) => { remove(): void };

/** The BGM host owns the context, including browser unlock and pause on blur. */
export class SoundEffects {
  private readonly buffers = new Map<string, Promise<AudioBuffer | undefined>>();
  private readonly last = new Map<string, number>();
  private readonly output: GainNode;
  private readonly unsubscribe: () => void;

  constructor(private context: AudioContext, private urls: Record<string, string>) {
    this.output = context.createGain();
    this.output.connect(context.destination);
    const refresh = () => { this.output.gain.value = audioGain(USER_SETTINGS.value.audio, 'se'); };
    refresh();
    this.unsubscribe = USER_SETTINGS.subscribe(refresh);
    // Warm only the tiny menu sounds before the first click.
    for (const key of ['hover', 'confirm', 'back', 'menu'] as const) void this.buffer(key);
  }

  private buffer(key: SoundEffect): Promise<AudioBuffer | undefined> {
    const files = SE_FILES[key];
    const name = typeof files === 'string' ? files : files[Math.floor(Math.random() * files.length)];
    let pending = this.buffers.get(name);
    if (!pending) {
      pending = (async () => {
        const url = this.urls[name];
        if (!url) throw new Error('Missing SE asset: ' + name);
        const response = await fetch(url);
        if (!response.ok) throw new Error(name + ': HTTP ' + response.status);
        return this.context.decodeAudioData(await response.arrayBuffer());
      })().catch(error => {
        console.warn('SE playback failed', name, error);
        this.buffers.delete(name);
        return undefined;
      });
      this.buffers.set(name, pending);
    }
    return pending;
  }

  async play(cue: SoundCue, gain = 1, signal?: AbortSignal): Promise<number | undefined> {
    const ctx = this.context;
    if (ctx.state !== 'running' || !this.output.gain.value) return;
    const take = typeof cue === 'object' && 'choices' in cue
      ? cue.choices[Math.floor(Math.random() * cue.choices.length)] : cue;
    if (!take) return;
    const parts = layers(take);
    if (!parts.length) return;
    const key = parts[0].sound;
    const mix = SE_MIX[key];
    if (mix?.orgasmOnly && !USER_SETTINGS.value.audio.orgasmSe) return;
    const group = mix?.group ?? key;
    const at = ctx.currentTime;
    const elapsed = (at - (this.last.get(group) ?? -Infinity)) * 1000;
    // Coalesce same-frame events, but keep intentional layers on one shared clock.
    if (elapsed < (mix?.gapMs ?? 12)) return;
    this.last.set(group, at);
    const repeat = elapsed < 245 ? mix?.repeatGain ?? 1 : 1;
    const buffers = await Promise.all(parts.map(layer => this.buffer(layer.sound)));
    const now = ctx.currentTime;
    if (signal?.aborted || ctx.state !== 'running' || now - at > 0.18 || !this.output.gain.value) return;
    let durationMs = 0;
    parts.forEach((layer, i) => {
      const buffer = buffers[i];
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const level = ctx.createGain();
      level.gain.value = gain * repeat * (SE_MIX[layer.sound]?.gain ?? 1) * (layer.gain ?? 1);
      source.connect(level).connect(this.output);
      source.onended = () => { source.disconnect(); level.disconnect(); };
      const delay = layer.delayMs ?? 0;
      const start = now + delay / 1000;
      const duration = Math.min(buffer.duration, (layer.durationMs ?? Infinity) / 1000);
      if (duration < buffer.duration) {
        level.gain.setValueAtTime(level.gain.value, start + Math.max(0, duration - 0.08));
        level.gain.linearRampToValueAtTime(0, start + duration);
        source.start(start, 0, duration);
      } else source.start(start);
      durationMs = Math.max(durationMs, delay + duration * 1000);
    });
    return durationMs;
  }

  repeat(cue: SoundCue, schedule: Schedule): () => void {
    const controller = new AbortController();
    let timer: ReturnType<Schedule> | undefined;
    const next = async () => {
      timer = undefined;
      if (controller.signal.aborted) return;
      const duration = await this.play(cue, 1, controller.signal);
      if (!duration || controller.signal.aborted) return;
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

export function playSe(cue?: SoundCue, gain = 1): void {
  if (cue) void player?.play(cue, gain);
}

export function repeatSe(cue: SoundCue, schedule: Schedule): (() => void) | undefined {
  return player?.repeat(cue, schedule);
}
