import cues from 'virtual:voice-index';
import { TITLE_VOICES } from '../data/voices';
import { audioGain, USER_SETTINGS } from '../models/userSettings';
import { gameAudioContext } from './bgm';
import { voiceMedia, VoicePieceCache, VoiceStream } from './voiceStream';

type TitleVoiceKind = 'base' | 'sigil' | 'touch';

/** The first three sigil touches use the editor's chronological cuts of one recording. */
export class TitleVoice {
  private readonly file = Object.keys(cues).find(file => cues[file].titleSigil.length >= 3 && voiceMedia[file]);
  private readonly cache = new VoicePieceCache();
  private current?: { stream: VoiceStream; kind: TitleVoiceKind };
  private turnedOn = false;
  private paused = false;
  private onPlaying?: (playing: boolean) => void;
  private gain?: GainNode;
  private readonly unsubscribe = USER_SETTINGS.subscribe(() => {
    const volume = audioGain(USER_SETTINGS.value.audio, 'voice');
    if (this.gain) this.gain.gain.value = volume;
    if (!volume) this.stop();
    else this.resumeBase();
  });

  play(touch: number, onPlaying?: (playing: boolean) => void): void {
    this.stop();
    this.turnedOn = touch >= 3;
    if (touch > 3) {
      this.start(TITLE_VOICES.sigilTurnedOn, 'sigil');
      this.resumeBase();
      return;
    }
    const range = this.file && cues[this.file].titleSigil[touch - 1];
    if (this.file && range) this.start(this.file, 'sigil', range, onPlaying);
    else this.resumeBase();
  }

  get isSigilPlaying(): boolean {
    return this.current?.kind === 'sigil';
  }

  get canTouchB(): boolean {
    return !this.paused && !this.isSigilPlaying;
  }

  touchB(): void {
    if (!this.canTouchB) return;
    this.start(this.turnedOn ? TITLE_VOICES.touchBTurnedOn : TITLE_VOICES.touchB, 'touch');
  }

  private resumeBase(): void {
    if (this.turnedOn && !this.paused && !this.current) this.start(TITLE_VOICES.base, 'base');
  }

  private start(file: string, kind: TitleVoiceKind, range?: { start: number; end: number },
    onPlaying?: (playing: boolean) => void): void {
    const volume = audioGain(USER_SETTINGS.value.audio, 'voice');
    const starts = cues[file]?.starts;
    if (this.paused || !volume || !voiceMedia[file] || (!range && !starts?.length)) return;
    const offset = range?.start ?? starts[Math.floor(Math.random() * starts.length)];
    if (this.current) this.stop();
    const ctx = gameAudioContext();
    if (!this.gain) {
      this.gain = ctx.createGain();
      this.gain.connect(ctx.destination);
    }
    this.gain.gain.value = volume;
    const stream = new VoiceStream({ offset, range }, voiceMedia[file], this.cache, ctx, this.gain, () => {
      if (this.current?.stream !== stream) return;
      this.onPlaying = onPlaying;
      onPlaying?.(true);
    }, error => {
      if (error) console.warn('Title voice playback failed', error);
      if (this.current?.stream !== stream) return;
      this.stop();
      if (kind !== 'base') this.resumeBase();
    });
    this.current = { stream, kind };
    // Release before scheduling so the first configured stop is the end of this touch.
    if (kind !== 'base' && !range) stream.release(cues[file].stops);
    void stream.fill();
  }

  pause(): void {
    this.paused = true;
    this.stop();
  }

  resume(): void {
    this.paused = false;
    this.resumeBase();
  }

  private stop(): void {
    this.current?.stream.stop();
    this.current = undefined;
    const onPlaying = this.onPlaying;
    this.onPlaying = undefined;
    onPlaying?.(false);
  }

  dispose(): void {
    this.stop();
    this.cache.clear();
    this.gain?.disconnect();
    this.unsubscribe();
  }
}
