import cues from 'virtual:voice-index';
import { audioGain, USER_SETTINGS } from '../models/userSettings';
import { gameAudioContext } from '../platform/bgm';
import type { BattleVoice, VoiceClip } from '../platform/battleVoice';

export function historyLabel(file: string): string {
  let label = '', width = 0;
  for (const character of file) {
    width += /^[\x00-\x7f\uff61-\uff9f]$/.test(character) ? 1 : 2;
    if (width > 2) break;
    label += character;
  }
  return label;
}

/** History keeps the actual choices and offsets, without pinning decoded files in memory. */
export class VoiceHistory {
  private clips: VoiceClip[] = [];
  private pinnedSlot?: number;
  private output?: ReturnType<BattleVoice['createStream']>;
  private gain?: GainNode;
  private readonly unsubscribe: () => void;
  private readonly unsubscribeVolume: () => void;
  selected?: VoiceClip;

  constructor(private readonly live: BattleVoice) {
    this.unsubscribe = live.onPlaybackStarted(clip => {
      if (this.clips[0]?.choice.file === clip.choice.file) this.clips[0] = clip;
      else {
        this.clips.unshift(clip);
        this.clips.length = Math.min(this.clips.length, 5);
      }
    });
    this.unsubscribeVolume = USER_SETTINGS.subscribe(() => this.updateVolume());
  }
  entries(livePlaying: boolean) {
    const offset = livePlaying ? 1 : 0;
    const entries = this.clips.slice(offset, offset + 4);
    if (this.pinnedSlot !== undefined && this.selected) {
      const index = entries.indexOf(this.selected);
      if (index >= 0) entries.splice(index, 1);
      // Keep the stop button in reach even after four newer voices played.
      entries.length = Math.max(entries.length, this.pinnedSlot);
      entries.splice(this.pinnedSlot, 0, this.selected);
      entries.length = Math.min(entries.length, 4);
    }
    return entries;
  }
  private updateVolume() {
    if (this.gain) this.gain.gain.value = audioGain(USER_SETTINGS.value.audio, 'voice');
  }
  async toggle(clip: VoiceClip, slot: number) {
    const same = this.selected === clip;
    this.stop();
    if (same) return;
    this.selected = clip;
    if (clip.event === 'base') this.pinnedSlot = slot;
    const finished = (error?: unknown) => {
      if (this.selected !== clip) return;
      if (error) console.warn('Voice audition failed',clip.choice.file,error);
      this.stop();
    };
    try {
      const ctx = gameAudioContext();
      this.gain = ctx.createGain();
      this.updateVolume();
      this.gain.connect(ctx.destination);
      const output = this.output = this.live.createStream(clip,this.gain,() => this.live.setAudible(false),finished);
      if (clip.event !== 'base' && !clip.range) output.release(cues[clip.choice.file].stops);
      await output.fill();
    } catch (error) { finished(error); }
  }
  get playback(): BattleVoice['playback'] {
    const clip = this.selected, output = this.output;
    if (!clip || !output?.started) return;
    return {...clip, track:output.track, elapsed:output.elapsed, stops:cues[clip.choice.file].stops};
  }
  stop() {
    this.selected = undefined;
    this.pinnedSlot = undefined;
    this.output?.stop();
    this.output = undefined;
    if (this.gain) {
      this.gain.disconnect(); this.gain = undefined;
      this.live.setAudible(true);
    }
  }
  dispose() {
    this.stop(); this.unsubscribe(); this.unsubscribeVolume();
  }
}
