import cues from 'virtual:voice-index';
import { VICTORY_DEFAULT_VOICE, type VoiceEvent } from '../data/voices';
import { audioGain, USER_SETTINGS } from '../models/userSettings';
import { selectVoicePool, type VoiceChoice, type VoiceFacts } from '../models/voiceSelection';
import { gameAudioContext } from './bgm';

const assets = import.meta.glob('../../assets/voice/*.mp3', { eager:true, query:'?url', import:'default' }) as Record<string,string>;
const urls = Object.fromEntries(Object.entries(assets).map(([path,url]) => [path.split('/').pop()!,url]));
const priority = {base:0, breath:1, end:2, touch:3, card:4, status:5, hp:6, ep:6, peak:7};
const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
type Range = {start:number; end:number};
export interface VoiceClip {
  choice: VoiceChoice; event: VoiceEvent; offset: number; range?: Range; ending?: Range;
}
interface VoicePlayback extends VoiceClip {
  elapsed: number; buffer: AudioBuffer; stops: number[];
}
interface Playing extends VoiceClip {
  file: string; action: number; hit?: symbol;
  nodes: AudioBufferSourceNode[]; at?: number; duration?: number;
  endAt?: number; released: boolean;
}

/** Stops are sorted cue offsets on a repeating audio buffer. */
export function nextVoiceStop(stops: readonly number[], position: number, duration: number) {
  return stops.find(ms => ms > position && ms < duration) ?? duration + (stops[0] ?? 0);
}

/** Schedule the chosen start and optional ending on the same audio clock. */
export function scheduleVoiceClip(clip: VoiceClip, buffer: AudioBuffer, ctx: AudioContext, gain: GainNode) {
  const at = ctx.currentTime;
  const source = (when:number, offset:number, end?:number) => {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = end === undefined;
    node.connect(gain);
    if (end === undefined) node.start(when,offset / 1000);
    else node.start(when,offset / 1000,(end-offset) / 1000);
    return node;
  };
  const nodes = [source(at,clip.offset,clip.range?.end)];
  let endAt: number | undefined;
  if (clip.ending && clip.range) {
    endAt = at + (clip.range.end-clip.range.start) / 1000;
    nodes.push(source(endAt,clip.ending.start,clip.ending.end));
  }
  return {at, nodes, endAt};
}

/** One foreground voice, with the latest eligible base underneath. Game logic never waits for audio. */
export class BattleVoice {
  private current?: Playing;
  private previousPeak?: {file:string; start:number; end:number};
  private base: VoiceChoice[] = [];
  private baseKey = '';
  private action = 0;
  private canInterruptPeak = false;
  private frozen = false;
  private disposed = false;
  private gain?: GainNode;
  private audible = true;
  private started?: (clip: VoiceClip) => void;
  onPlaybackStarted(listener: (clip: VoiceClip) => void) {
    this.started = listener;
    return () => { if (this.started === listener) this.started = undefined; };
  }
  setAudible(audible: boolean) {
    this.audible = audible;
    this.updateVolume();
  }
  private readonly cache = new Map<string, AudioBuffer>();
  private decoding = Promise.resolve();
  private pending?: {file:string; cancel:AbortController; result:Promise<AudioBuffer>};
  private readonly unsubscribe = USER_SETTINGS.subscribe(() => this.updateVolume());
  constructor(private readonly facts: (event: VoiceEvent) => VoiceFacts, private readonly files = urls) {}

  private updateVolume() {
    const {audio} = USER_SETTINGS.value;
    if (this.gain) this.gain.gain.value = this.audible ? audioGain(audio, 'voice') : 0;
  }
  private pool(event: VoiceEvent, extra: VoiceFacts = {}) {
    return selectVoicePool(event, {...this.facts(event), ...extra}, (file,rule) =>
      !!this.files[file] && !!cues[file] && (event === 'peak' ? cues[file].peaks.length > 0 : rule.intervals ? cues[file][rule.intervals].length > 0 : cues[file].starts.length > 0));
  }
  beginAction() { this.action++; this.canInterruptPeak = true; }
  endAction() { this.canInterruptPeak = false; }
  refreshBase() {
    if (this.frozen || this.disposed) return;
    const facts = this.facts('base');
    const key = JSON.stringify(facts);
    if (key === this.baseKey) return;
    this.baseKey = key;
    this.base = selectVoicePool('base', facts, file => !!this.files[file] && !!cues[file]?.starts.length);
    this.resumeBase();
  }
  private resumeBase() {
    if (this.disposed || (this.current && this.current.event !== 'base')) return;
    if (this.current) {
      if (!this.current.released && !this.base.some(c => c.file === this.current?.file)) {
        this.current.released = true;
        this.scheduleRelease(this.current);
      }
      return;
    }
    if (this.base.length) this.start('base', this.base);
  }
  victory(savedFile?: string) {
    this.refreshBase();
    this.frozen = true;
    const continued = this.current?.event === 'base' && this.base.some(c => c.file === this.current?.file)
      ? this.current.file : undefined;
    const file = savedFile && typeof this.files[savedFile] === 'string' && cues[savedFile]?.starts.length ? savedFile
      : continued ?? (this.base.length ? pick(this.base).file : VICTORY_DEFAULT_VOICE);
    this.base = [this.base.find(choice => choice.file === file) ?? {file}];
    if (this.current?.event !== 'base' || this.current.file !== file) this.clear();
    if (this.files[file] && cues[file]?.starts.length) this.resumeBase();
    return file;
  }
  play(event: Exclude<VoiceEvent,'base'>, extra: VoiceFacts = {}, hit?: symbol): (() => void) | undefined {
    if (this.frozen || this.disposed) return;
    const active = this.current;
    const phase = active?.endAt !== undefined && gameAudioContext().currentTime >= active.endAt ? 'end' : active?.event;
    if (active && phase === 'peak') {
      if (event === 'peak' && hit === active.hit) return;
      if (event !== 'peak' && !(this.canInterruptPeak && active.action !== this.action &&
        (event === 'card' || event === 'ep' || event === 'hp' || event === 'status'))) return;
    } else if (active && phase && priority[event] < priority[phase] && (active.action === this.action || event === 'breath')) return;
    const pool = this.pool(event, extra);
    if (!pool.length) return;
    this.clear();
    const playback = this.start(event,pool,hit);
    return () => {
      playback.released = true;
      this.scheduleRelease(playback);
    };
  }
  private start(event: VoiceEvent, pool: VoiceChoice[], hit?: symbol) {
    const previous = this.previousPeak;
    const ranges = (file:string) => cues[file].peaks.filter(r =>
      file !== previous?.file || r.start !== previous.start || r.end !== previous.end);
    const alternatives = event === 'peak' ? pool.filter(c => ranges(c.file).length) : [];
    const choice = pick(alternatives.length ? alternatives : pool);
    const track = cues[choice.file];
    let range: Range | undefined, ending: Range | undefined;
    if (event === 'peak') {
      range = pick(alternatives.length ? ranges(choice.file) : track.peaks);
      this.previousPeak = {file:choice.file, ...range};
      if (track.ends.length) ending = pick(track.ends);
    } else if (choice.rule?.intervals) {
      range = pick(track[choice.rule.intervals]);
    }
    const playback: Playing = {file:choice.file,choice,event,action:this.action,hit,range,ending,
      nodes:[],released:false,offset:range?.start ?? pick(track.starts)};
    this.current = playback;
    void this.output(playback).catch(error => {
      if (this.current !== playback) return;
      console.warn('Voice playback failed', playback.file, error);
      this.clear();
      if (event !== 'base') this.resumeBase();
    });
    return playback;
  }
  async readBuffer(file: string, signal: AbortSignal) {
    signal.throwIfAborted();
    const cached = this.cache.get(file);
    if (cached) {
      this.cache.delete(file);
      this.cache.set(file, cached);
      return cached;
    }
    const response = await fetch(this.files[file], {signal});
    if (!response.ok) throw Error('HTTP ' + response.status);
    const bytes = await response.arrayBuffer();
    // Serialize decodes, including requests from other consumers of the same cache.
    const decode = this.decoding.then(() => {
      signal.throwIfAborted();
      return gameAudioContext().decodeAudioData(bytes);
    });
    this.decoding = decode.then(() => {}, () => {});
    const buffer = await decode;
    signal.throwIfAborted();
    if (this.disposed) throw new DOMException('Disposed', 'AbortError');
    this.cache.set(file,buffer);
    let size = 0;
    for (const [key, item] of [...this.cache].reverse()) {
      size += item.length * item.numberOfChannels * 4;
      if (key !== file && size > 64 * 1024 * 1024) this.cache.delete(key);
    }
    return buffer;
  }
  private async load(file: string) {
    if (this.pending?.file === file) return this.pending.result;
    this.pending?.cancel.abort();
    const cancel = new AbortController();
    const result = this.readBuffer(file, cancel.signal);
    this.pending = {file,cancel,result};
    try {return await result;} finally { if (this.pending?.cancel === cancel) this.pending = undefined; }
  }
  private async output(p: Playing) {
    const buffer = await this.load(p.file);
    if (this.current !== p) return;
    const ctx = gameAudioContext();
    if (!this.gain) {
      this.gain = ctx.createGain();
      this.updateVolume();
      this.gain.connect(ctx.destination);
    }
    Object.assign(p, scheduleVoiceClip(p, buffer, ctx, this.gain));
    p.duration = buffer.duration * 1000;
    p.nodes[p.nodes.length - 1].onended = () => {
      if (this.current !== p) return;
      this.clear(); this.resumeBase();
    };
    this.scheduleRelease(p);
    this.started?.({choice:p.choice, event:p.event, offset:p.offset, range:p.range, ending:p.ending});
  }
  /** Read-only source and timeline of the current playback. */
  get playback(): VoicePlayback | undefined {
    const p = this.current;
    const buffer = p?.nodes[0]?.buffer;
    if (!p || p.at === undefined || !p.duration || !buffer) return;
    return { choice: p.choice, event: p.event, offset: p.offset, range: p.range, ending: p.ending,
      elapsed: Math.max(0, (gameAudioContext().currentTime - p.at) * 1000), buffer, stops: cues[p.file].stops };
  }

  private scheduleRelease(p: Playing) {
    if (!p.released || this.current !== p || p.range || p.at === undefined || !p.duration) return;
    const ctx = gameAudioContext();
    const position = (p.offset + (ctx.currentTime-p.at)*1000) % p.duration;
    const stops = cues[p.file].stops;
    const next = nextVoiceStop(stops, position, p.duration);
    p.nodes[0].stop(ctx.currentTime + (next-position)/1000);
  }
  private clear() {
    const old = this.current;
    this.current = undefined;
    for (const node of old?.nodes ?? []) {
      node.onended = null; node.stop(); node.disconnect(); node.buffer = null;
    }
  }
  dispose() {
    this.disposed = true; this.clear(); this.pending?.cancel.abort(); this.cache.clear();
    this.gain?.disconnect(); this.unsubscribe();
  }
}
