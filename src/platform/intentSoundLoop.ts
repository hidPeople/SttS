import type { IntentLoop } from '../data/soundEffects';

// Prepare a dedicated decoded buffer once. Blend the outgoing tail into
// the samples just before loopStart, then let Web Audio handle every wrap.
export function prepareIntentLoop(buffer: AudioBuffer, loop: IntentLoop): void {
  const sample = (ms: number) => Math.round(ms * buffer.sampleRate / 1000);
  const start = sample(loop.startMs), end = sample(loop.endMs), n = sample(loop.crossfadeMs);
  if (start < 0 || end <= start || end > buffer.length || n < 0 || n > Math.min(start, end - start) || loop.fadeOutMs < 0) {
    throw new RangeError('Invalid intent sound loop');
  }
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const pcm = buffer.getChannelData(channel);
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      const weight = t * t * (3 - 2 * t);
      pcm[end - n + i] += weight * (pcm[start - n + i] - pcm[end - n + i]);
    }
  }
}

export function startIntentLoop(source: AudioBufferSourceNode, level: GainNode, loop: IntentLoop, when: number) {
  source.loop = true;
  source.loopStart = loop.startMs / 1000;
  source.loopEnd = loop.endMs / 1000;
  source.start(when);
  return (at: number) => {
    const end = at + loop.fadeOutMs / 1000;
    level.gain.setValueAtTime(level.gain.value, at);
    level.gain.linearRampToValueAtTime(0, end);
    source.stop(end);
  };
}
