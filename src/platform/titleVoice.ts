import cues from 'virtual:voice-index';
import { audioGain, USER_SETTINGS } from '../models/userSettings';
import { gameAudioContext } from './bgm';
import { voiceMedia, VoicePieceCache, VoiceStream } from './voiceStream';

/** Keep all three touches on the same recording, in the editor's chronological order. */
export class TitleVoice {
  private readonly file = Object.keys(cues).find(file => cues[file].titleSigil.length >= 3 && voiceMedia[file]);
  private readonly cache = new VoicePieceCache();
  private stream?: VoiceStream;
  private gain?: GainNode;
  private readonly unsubscribe = USER_SETTINGS.subscribe(() => {
    if (this.gain) this.gain.gain.value = audioGain(USER_SETTINGS.value.audio, 'voice');
  });

  play(touch: number): void {
    this.stop();
    if (!this.file) return;
    const range = cues[this.file].titleSigil[touch - 1];
    const volume = audioGain(USER_SETTINGS.value.audio, 'voice');
    if (!range || !volume) return;
    const ctx = gameAudioContext();
    if (!this.gain) {
      this.gain = ctx.createGain();
      this.gain.connect(ctx.destination);
    }
    this.gain.gain.value = volume;
    const clip = { offset: range.start, range };
    const stream = new VoiceStream(clip, voiceMedia[this.file], this.cache, ctx, this.gain, () => {}, error => {
      if (error) console.warn('Title voice playback failed', error);
      if (this.stream === stream) this.stop();
    });
    this.stream = stream;
    void stream.fill();
  }

  stop(): void {
    this.stream?.stop();
    this.stream = undefined;
  }

  dispose(): void {
    this.stop();
    this.cache.clear();
    this.gain?.disconnect();
    this.unsubscribe();
  }
}
