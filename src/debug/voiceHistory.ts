import cues from 'virtual:voice-index';
import { audioGain, USER_SETTINGS } from '../models/userSettings';
import { gameAudioContext } from '../platform/bgm';
import { scheduleVoiceClip, type BattleVoice, type VoiceClip } from '../platform/battleVoice';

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
  private request?: AbortController;
  private output?: ReturnType<typeof scheduleVoiceClip>;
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
  entry(index: number, livePlaying: boolean) {
    return this.clips[index + (livePlaying ? 1 : 0)];
  }
  private updateVolume() {
    if (this.gain) this.gain.gain.value = audioGain(USER_SETTINGS.value.audio, 'voice');
  }
  async toggle(clip: VoiceClip) {
    const same = this.selected === clip;
    this.stop();
    if (same) return;
    const request = this.request = new AbortController();
    this.selected = clip;
    try {
      const buffer = await this.live.readBuffer(clip.choice.file, request.signal);
      if (request.signal.aborted) return;
      const ctx = gameAudioContext();
      this.gain = ctx.createGain();
      this.updateVolume();
      this.gain.connect(ctx.destination);
      this.live.setAudible(false);
      const output = this.output = scheduleVoiceClip(clip, buffer, ctx, this.gain);
      if (!clip.range) {
        const stops = cues[clip.choice.file].stops;
        const end = stops.find(ms => ms > clip.offset) ?? (buffer.duration * 1000 + (stops[0] ?? 0));
        output.nodes[0].stop(output.at + (end - clip.offset) / 1000);
      }
      output.nodes[output.nodes.length - 1].onended = () => { if (this.request === request) this.stop(); };
    } catch (error) {
      if (request.signal.aborted) return;
      console.warn('Voice audition failed', clip.choice.file, error);
      this.stop();
    }
  }
  get playback(): BattleVoice['playback'] {
    const clip = this.selected, output = this.output;
    const buffer = output?.nodes[0].buffer;
    if (!clip || !output || !buffer) return;
    return { ...clip, buffer, elapsed: (gameAudioContext().currentTime - output.at) * 1000, stops: cues[clip.choice.file].stops };
  }
  stop() {
    this.request?.abort();
    this.request = undefined;
    this.selected = undefined;
    for (const node of this.output?.nodes ?? []) {
      node.onended = null; node.stop(); node.disconnect(); node.buffer = null;
    }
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
