import media, {pieceMs, leadMs} from 'virtual:voice-media';
import {gameAudioContext} from './bgm';
import type {VoiceClip} from './battleVoice';

export interface VoiceMediaTrack {directory:string; duration:number}
export const voiceMedia = media;
export function nextVoiceStop(stops: readonly number[], position: number, duration: number) {
  return stops.find(ms => ms > position && ms < duration) ?? duration + (stops[0] ?? 0);
}

interface PieceLoad {
  controller: AbortController;
  result: Promise<AudioBuffer>;
  readers: number;
  decoding: boolean;
}

/** Shared by battle playback and its history. Cache only the recently heard compressed-file pieces as PCM. */
export class VoicePieceCache {
  private buffers = new Map<string, AudioBuffer>();
  private pending = new Map<string, PieceLoad>();
  private bytes = 0;
  async read(track: VoiceMediaTrack, index: number, signal: AbortSignal) {
    signal.throwIfAborted();
    const url = track.directory + index + '.ogg';
    const cached = this.buffers.get(url);
    if (cached) {
      this.buffers.delete(url); this.buffers.set(url,cached);
      return cached;
    }
    let load = this.pending.get(url);
    if (!load) {
      const controller = new AbortController();
      const request: PieceLoad = {
        controller, readers: 0, decoding: false,
        result: this.decode(url, controller.signal).finally(() => {
          if (this.pending.get(url) === request) this.pending.delete(url);
        }),
      };
      this.pending.set(url, request);
      load = request;
    }
    const shared = load;
    shared.readers++;
    const cancel = () => {
      shared.readers--;
      // A new clip can replace the old one synchronously. Keep its request
      // through that handoff, but cancel abandoned network reads.
      queueMicrotask(() => {
        if (!shared.readers && !shared.decoding && this.pending.get(url) === shared) {
          this.pending.delete(url);
          shared.controller.abort();
        }
      });
    };
    signal.addEventListener('abort', cancel, { once:true });
    try {
      const buffer = await shared.result;
      signal.throwIfAborted();
      return buffer;
    } finally {
      signal.removeEventListener('abort', cancel);
      if (!signal.aborted) shared.readers--;
    }
  }
  private async decode(url: string, signal: AbortSignal) {
    const response = await fetch(url,{signal});
    if (!response.ok) throw Error('Voice HTTP ' + response.status);
    const bytes = await response.arrayBuffer();
    signal.throwIfAborted();
    // decodeAudioData itself cannot be aborted. A later reader can still join.
    const load = this.pending.get(url)!;
    load.decoding = true;
    const buffer = await gameAudioContext().decodeAudioData(bytes);
    signal.throwIfAborted();
    if (load.readers > 0) {
      this.buffers.set(url,buffer);
      this.bytes += buffer.length * buffer.numberOfChannels * 4;
      for (const [key,old] of this.buffers) {
        if (this.bytes <= 8 * 1024 * 1024) break;
        this.buffers.delete(key);
        this.bytes -= old.length * old.numberOfChannels * 4;
      }
    }
    return buffer;
  }
  clear() {
    for (const load of this.pending.values()) load.controller.abort();
    this.pending.clear();
    this.buffers.clear();
    this.bytes = 0;
  }
}

type Scheduled = {node:AudioBufferSourceNode; at:number; elapsed:number; length:number};

/** Logical positions stay on the original file's timeline; nodes use piece-local offsets. */
export class VoiceStream {
  private readonly cancel = new AbortController();
  private scheduled: Scheduled[] = [];
  private cursor = 0;
  private played = 0;
  private until: number;
  private filling = false;
  private nextAt = 0;
  private endingAt = 0;
  started = false;

  constructor(private clip: Pick<VoiceClip, 'offset' | 'range' | 'ending' | 'endingGapMs'> & {endingTrack?:VoiceMediaTrack;lengthMs?:number}, readonly track: VoiceMediaTrack, private cache: VoicePieceCache,
    private ctx: AudioContext, private gain: GainNode, private onStarted: () => void,
    private onEnd: (error?: unknown) => void) {
    this.until = clip.lengthMs ?? (clip.range ? clip.range.end - clip.offset + (clip.ending ? clip.ending.end - clip.ending.start : 0) : Infinity);
  }

  get elapsed() {
    let ms = this.played;
    for (const entry of this.scheduled) {
      if (entry.at > this.ctx.currentTime) break;
      ms = entry.elapsed + Math.min(entry.length, (this.ctx.currentTime - entry.at) * 1000);
    }
    return ms;
  }
  get inEnding() {
    return !!this.clip.range && !!this.clip.ending && this.ctx.currentTime >= this.endingAt && this.elapsed >= this.clip.range.end - this.clip.offset;
  }
  release(stops: number[]) {
    if (this.clip.range || Number.isFinite(this.until)) return;
    const elapsed = this.elapsed;
    const pos = (this.clip.offset + elapsed) % this.track.duration;
    this.until = elapsed + nextVoiceStop(stops,pos,this.track.duration) - pos;
    for (const entry of this.scheduled) {
      if (this.until < entry.elapsed + entry.length) entry.node.stop(entry.at + Math.max(0,this.until - entry.elapsed)/1000);
    }
  }
  private section() {
    const {offset,range,ending} = this.clip;
    if (!range) return {position:(offset+this.cursor)%this.track.duration, end:this.track.duration};
    const firstLength = range.end - offset;
    if (this.cursor < firstLength || !ending) return {position:offset+this.cursor, end:range.end};
    return {position:ending.start+this.cursor-firstLength, end:ending.end, track:this.clip.endingTrack};
  }
  async fill() {
    if (this.filling || this.cancel.signal.aborted) return;
    this.filling = true;
    try {
      while (!this.cancel.signal.aborted && this.scheduled.length < 2 && this.cursor < this.until) {
        const {position,end,track=this.track} = this.section();
        // Near a join, its lead-in already contains the requested start. Avoid loading a
        // separate piece just to play its final milliseconds before the next one is ready.
        const index = Math.min(Math.floor((position + leadMs / 2) / pieceMs), Math.ceil(track.duration / pieceMs) - 1);
        const buffer = await this.cache.read(track,index,this.cancel.signal);
        if (this.cancel.signal.aborted || this.cursor >= this.until) break;
        const length = Math.min(end - position, (index+1)*pieceMs - position, this.until - this.cursor);
        if (!(length > 0)) throw Error('Invalid voice interval at ' + position);
        const node = this.ctx.createBufferSource();
        node.buffer = buffer; node.connect(this.gain);
        const at = Math.max(this.ctx.currentTime,this.nextAt);
        const entry = {node,at,elapsed:this.cursor,length};
        this.scheduled.push(entry);
        node.onended = () => {
          node.disconnect(); node.buffer = null;
          this.scheduled = this.scheduled.filter(other => other !== entry);
          this.played = Math.max(this.played, Math.min(this.until,entry.elapsed + entry.length));
          if (this.played >= this.until) this.onEnd();
          else void this.fill();
        };
        const origin = Math.max(0,index*pieceMs - leadMs);
        node.start(at,(position-origin)/1000,length/1000);
        this.cursor += length;
        this.nextAt = at + length/1000;
        // Insert the pause once at the join, even if the two sections span many pieces.
        if (this.clip.endingGapMs && this.clip.ending && this.clip.range && this.cursor === this.clip.range.end - this.clip.offset) {
          this.nextAt += this.clip.endingGapMs / 1000;
          this.endingAt = this.nextAt;
        }
        if (!this.started) { this.started = true; this.onStarted(); }
      }
    } catch (error) {
      if (!this.cancel.signal.aborted) this.onEnd(error);
    } finally { this.filling = false; }
  }
  stop() {
    this.cancel.abort();
    for (const {node} of this.scheduled) {
      node.onended = null; node.stop(); node.disconnect(); node.buffer = null;
    }
    this.scheduled = [];
  }
}
