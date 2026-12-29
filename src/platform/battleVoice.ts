import cues from 'virtual:voice-index';
import { BASE_VOICE_PROFILES } from '../data/baseVoice';
import { VICTORY_DEFAULT_VOICE, type VoiceEvent } from '../data/voices';
import { audioGain, USER_SETTINGS } from '../models/userSettings';
import { voiceAllowed, selectBaseVoices, selectVoicePool, type VoiceChoice, type VoiceFacts } from '../models/voiceSelection';
import { cooldownCuts, type CooldownOrigin } from '../models/voiceCooldown';
import { gameAudioContext } from './bgm';
import { peakGroups, type PeakCut, type PeakPhase } from '../models/peakTiming';

import { VoiceStream, VoicePieceCache, voiceMedia, type VoiceMediaTrack } from './voiceStream';

const priority = {base:0, cooldown:0, gaggedRelease:0, breath:1, end:2, touch:3, card:4, status:5, hp:6, ep:6, peak:7};
const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
type Range = {start:number; end:number};
export interface VoiceClip {
  choice: VoiceChoice; event: VoiceEvent | 'cooldown' | 'gaggedRelease'; offset: number; range?: PeakCut; ending?: Range; endingGapMs?: number;
}
interface VoicePlayback extends VoiceClip {
  elapsed: number; track: VoiceMediaTrack; stops: number[];
}
interface Playing extends VoiceClip {
  file: string; action: number; hit?: symbol;
  stream?: VoiceStream; released: boolean; fromBase: boolean;
}

/** One foreground voice, with the latest eligible base underneath. Game logic never waits for audio. */
export class BattleVoice {
  private current?: Playing;
  private previousPeak?: {file:string; start:number; end?:number};
  private baseHolds = 0;
  private pendingPeakEnd?: string;
  private base: VoiceChoice[] = [];
  private baseKey = '';
  private baseIntensity?: number;
  private action = 0;
  private canInterruptPeak = false;
  private frozen = false;
  private disposed = false;
  private gain?: GainNode;
  private audible = true;
  private conversationActive = false;
  setConversationActive(active:boolean) {
    if(this.conversationActive === active)return;
    this.conversationActive=active;
    this.updateVolume();
  }
  private started?: (clip: VoiceClip) => void;
  onPlaybackStarted(listener: (clip: VoiceClip) => void) {
    this.started = listener;
    return () => { if (this.started === listener) this.started = undefined; };
  }
  setAudible(audible: boolean) {
    this.audible = audible;
    this.updateVolume();
  }
  private readonly cache = new VoicePieceCache();
  private readonly unsubscribe = USER_SETTINGS.subscribe(() => this.updateVolume());
  constructor(private readonly facts: (event: VoiceEvent) => VoiceFacts, private readonly files = voiceMedia) {}

  private updateVolume() {
    const {audio} = USER_SETTINGS.value;
    if (this.gain) this.gain.gain.value = this.audible && !this.conversationActive ? audioGain(audio, 'voice') : 0;
  }
  private stopExcludedVoice(facts: VoiceFacts) {
    if (this.current && !voiceAllowed(facts, this.current.file, this.current.choice.rule)) {
      this.clear();
      this.baseKey = '';
    }
  }
  holdBase() {
    this.baseHolds++;
    return () => {
      this.baseHolds--;
      this.refreshBase();
      this.resumeBase();
    };
  }
  beginAction() { this.action++; this.canInterruptPeak = true; }
  endAction() { this.canInterruptPeak = false; }
  refreshBase() {
    if (this.frozen || this.disposed) return;
    const facts = this.facts('base');
    this.stopExcludedVoice(facts);
    const key = JSON.stringify(facts);
    if (key === this.baseKey) return;
    this.baseKey = key;
    const result = selectBaseVoices(facts, file => !!this.files[file] && !!cues[file]?.starts.length, this.baseIntensity);
    this.base = result.choices;
    this.baseIntensity = result.intensity;
    if ((this.current?.event === 'cooldown' || this.current?.event === 'gaggedRelease')
        && (this.base.length || !this.canCoolDown(facts))) this.clear();
    this.resumeBase(facts);
  }
  private canCoolDown(facts: VoiceFacts) {
    return !this.frozen && !this.disposed && !this.baseHolds && !this.base.length && this.baseIntensity === 0
      && !facts.Death && !facts.Fainted && !facts.Gagged;
  }
  private resumeBase(currentFacts?: VoiceFacts) {
    if (this.disposed || this.baseHolds || (this.current && this.current.event !== 'base')) return;
    if (this.current) {
      if (!this.current.released && !this.base.some(c => c.file === this.current?.file)) {
        this.current.released = true;
        this.scheduleRelease(this.current);
      }
      return;
    }
    // An ending may finish during turn-start consumption. Wait for its final base selection.
    if (this.pendingPeakEnd) {
      const source = this.pendingPeakEnd;
      this.pendingPeakEnd = undefined;
      if (this.canCoolDown(currentFacts ?? this.facts('base'))) {
        const remaining = this.cooldownClips(source, 'peakEnd');
        const next = remaining.shift();
        if (next) {
          this.playClip(next, undefined, false, remaining);
          return;
        }
      }
    }
    if (this.base.length) {
      const facts = currentFacts ?? this.facts('base');
      const allowed = this.base.filter(choice => voiceAllowed(facts, choice.file, choice.rule));
      if (allowed.length) this.start('base', allowed);
    }
  }
  victory(savedFile?: string) {
    this.refreshBase();
    this.frozen = true;
    const continued = this.current?.event === 'base' && this.base.some(c => c.file === this.current?.file)
      ? this.current.file : undefined;
    let file = savedFile;
    if (file === undefined || (file !== '' && !(Object.prototype.hasOwnProperty.call(this.files, file) && cues[file]?.starts.length))) {
      file = continued ?? (this.base.length ? pick(this.base).file : VICTORY_DEFAULT_VOICE);
    }
    const choice = this.base.find(candidate => candidate.file === file) ?? {file};
    // Empty string persists a deliberately silent victory through reward save/load.
    if (!file || !voiceAllowed(this.facts('base'), file, choice.rule)) {
      this.clear();
      this.base = [];
      return '';
    }
    this.base = [choice];
    if (this.current?.event !== 'base' || this.current.file !== file) this.clear();
    if (this.files[file] && cues[file]?.starts.length) this.resumeBase();
    return file;
  }
  /** Only the audible main cut drives the portrait. Ending audio has a separate clock. */
  peakMotion() {
    const p = this.current;
    if (p?.event !== 'peak' || !p.range?.motion || !p.stream?.started || !this.gain?.gain.value) return;
    const elapsed = p.stream.elapsed;
    if (elapsed >= p.range.end - p.offset) return;
    return { stream: p.stream, motion: p.range.motion, elapsed };
  }
  /** Signed times from the current audio position, not from the request to load a clip. */
  peakTiming(hit: symbol) {
    const p = this.current;
    const core = p?.range?.climax;
    if (!p || p.event !== 'peak' || p.hit !== hit || !core || !p.stream?.started ||
        !this.audible || !audioGain(USER_SETTINGS.value.audio, 'voice')) return;
    const position = p.offset + p.stream.elapsed;
    return { start: core.start - position, end: core.end - position };
  }
  play(event: Exclude<VoiceEvent,'base'>, extra: VoiceFacts = {}, hit?: symbol, peakPhase: PeakPhase = 'first'): (() => void) | undefined {
    if (this.frozen || this.disposed) return;
    const facts = {...this.facts(event), ...extra};
    this.stopExcludedVoice(facts);
    const active = this.current;
    const phase = active?.stream?.inEnding ? 'end' : active?.event;
    if (active && phase === 'peak') {
      if (event !== 'peak' && !(this.canInterruptPeak && active.action !== this.action &&
        (event === 'card' || event === 'ep' || event === 'hp' || event === 'status'))) return;
    } else if (active && phase && priority[event] < priority[phase] && (active.action === this.action || event === 'breath')) return;
    const pool = selectVoicePool(event, facts, (file, rule) => {
      const track = cues[file];
      if (!this.files[file] || !track) return false;
      if (event === 'peak' && peakPhase === 'hold') {
        return !rule.intervals && track.ends.length > 0 && track.peaks.some(cut => cut.climax && cut.climax.start > cut.start);
      }
      const key = rule.intervals ?? (event === 'peak' ? 'peaks' : 'starts');
      return track[key === 'normalCue' ? 'starts' : key].length > 0;
    });
    if (!pool.length) return;
    if (active && phase === 'peak' && event === 'peak' && hit === active.hit) {
      // Keep this take across repeats. Re-evaluate a changed table on the next
      // step if the currently audible main section is still protected.
      if (pool.some(c => c.file === active.file)) return;
      const core = hit && this.peakTiming(hit);
      if (core && core.start <= 0 && core.end > 0) return;
    }
    // A second EP reaction can replace the first after the connection has already cleared.
    const fromBase = event === 'ep' && !!active &&
      (active.event === 'base' ? !!active.stream?.started : active.fromBase && active.action === this.action);
    this.clear();
    const playback = this.start(event,pool,hit,peakPhase,fromBase);
    return () => {
      playback.released = true;
      this.scheduleRelease(playback);
    };
  }
  private start(event: VoiceEvent, pool: VoiceChoice[], hit?: symbol, phase: PeakPhase = 'first', fromBase = false) {
    const previous = this.previousPeak;
    const ranges = (file:string) => peakGroups(cues[file].peaks, phase,
      previous?.file === file && previous.end !== undefined ? {start:previous.start, end:previous.end} : undefined);
    const starts = (file:string) => cues[file].starts.filter(ms => file !== previous?.file || ms !== previous.start);
    const alternatives = event === 'peak' ? pool.filter(c =>
      c.rule?.intervals === 'normalCue' ? starts(c.file).length : ranges(c.file).length) : [];
    const choice = pick(alternatives.length ? alternatives : pool);
    const track = cues[choice.file];
    let range: PeakCut | undefined, ending: Range | undefined;
    let offset: number;
    const intervals = choice.rule?.intervals;
    if (intervals === 'normalCue') {
      offset = pick(alternatives.length ? starts(choice.file) : track.starts);
      if (event === 'peak') this.previousPeak = {file:choice.file, start:offset};
    } else if (event === 'peak') {
      range = pick(pick(alternatives.length ? ranges(choice.file) : peakGroups(track.peaks, phase)));
      offset = range.start;
      this.previousPeak = {file:choice.file, ...(range.climax ?? range)};
      if (track.ends.length) ending = pick(track.ends);
      // Keep the original core timing for the bar rise, but never schedule its audio.
      if (phase === 'hold' && range.climax) range = { ...range, end: range.climax.start };
    } else if (intervals) {
      range = pick(track[intervals]);
      offset = range.start;
    } else {
      offset = pick(track.starts);
    }
    return this.playClip({choice,event,offset,range,ending,endingGapMs:phase === 'hold' ? 500 : undefined},hit,fromBase);
  }
  private cooldownClips(source: string, origin: CooldownOrigin): VoiceClip[] {
    const cooldownFrom = origin === 'peakEnd' ? { peakEnd: source } : source;
    return cooldownCuts(source, origin, file => this.files[file]?.duration).map(({ event, file, start, end }) => ({
      event, choice: { file, cooldownFrom }, offset: start, range: { start, end },
    }));
  }
  private playClip(clip: VoiceClip, hit?: symbol, fromBase = false, remaining: VoiceClip[] = []): Playing {
    const {choice,event} = clip;
    const playback: Playing = {...clip,file:choice.file,action:this.action,hit,released:false,fromBase};
    this.current = playback;
    const finished = (error?: unknown) => {
      if (this.current !== playback) return;
      if (error) console.warn('Voice playback failed', playback.file, error);
      this.clear();
      if (!error && event === 'peak' && playback.ending) {
        this.pendingPeakEnd = playback.file;
      } else if (!error && this.canCoolDown(this.facts('base'))) {
        if (playback.released && (event === 'base' || fromBase)) {
          remaining = this.cooldownClips(playback.file, event === 'base' ? 'base' : 'ep');
        }
        const next = remaining.shift();
        if (next) {
          this.playClip(next,undefined,false,remaining);
          return;
        }
      }
      if (!error || event !== 'base') this.resumeBase();
    };
    try {
      if (!this.gain) {
        const ctx = gameAudioContext();
        this.gain = ctx.createGain();
        this.updateVolume();
        this.gain.connect(ctx.destination);
      }
      const stream = this.createStream(playback, this.gain, () => {
        this.started?.(clip);
      }, finished);
      playback.stream = stream;
      void stream.fill();
    } catch (error) { finished(error); }
    return playback;
  }
  createStream(clip:VoiceClip, gain:GainNode, started:()=>void, ended:(error?:unknown)=>void) {
    return new VoiceStream(clip,this.files[clip.choice.file],this.cache,gameAudioContext(),gain,started,ended);
  }
  get reactionIntensity(): number {
    const file = this.current?.event === 'base' ? this.current.file : this.base[0]?.file;
    return file ? BASE_VOICE_PROFILES[file]?.intensity ?? this.baseIntensity ?? 0 : this.baseIntensity ?? 0;
  }

  get baseRhythm() {
    const p = this.current;
    if (p?.event !== 'base' || !p.stream?.started) return;
    const profile = BASE_VOICE_PROFILES[p.file];
    if (profile?.bpm) return { bpm:profile.bpm, intensity:profile.intensity, elapsed:p.stream.elapsed };
  }
  get playback(): VoicePlayback | undefined {
    const p = this.current;
    if (!p?.stream?.started) return;
    return {choice:p.choice,event:p.event,offset:p.offset,range:p.range,ending:p.ending,endingGapMs:p.endingGapMs,
      elapsed:p.stream.elapsed,track:p.stream.track,stops:cues[p.file].stops};
  }
  private scheduleRelease(p: Playing) {
    p.stream?.release(cues[p.file].stops);
  }
  private clear() {
    this.pendingPeakEnd = undefined;
    this.current?.stream?.stop();
    this.current = undefined;
  }
  dispose() {
    this.disposed = true; this.clear(); this.cache.clear();
    this.gain?.disconnect(); this.unsubscribe();
  }
}
