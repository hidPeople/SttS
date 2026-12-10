import { voiceConditionStrength, type VoiceChoice } from '../models/voiceSelection';
import type { BattleVoice } from '../platform/battleVoice';

export function selectedVoiceConditions(choice: VoiceChoice): string[] {
  if (!choice.rule || !choice.facts) return [];
  const facts = choice.facts;
  return choice.rule.when.map(group => {
    const tokens = typeof group === 'string' ? [group] : group;
    const scores = tokens.map(token => voiceConditionStrength(token, facts));
    const best = Math.max(...scores);
    return tokens.filter((_, i) => scores[i] === best).join(' / ');
  });
}

/** Fixed clips use their scheduled range. For looped voices show the section between
 * eligible stopping points, including the section that crosses the end of the file. */
export function playingSection(source: BattleVoice['playback']) {
  if (!source) return;
  const {buffer, choice, elapsed, ending, event, offset, range, stops} = source;
  if (range) {
    const length = range.end - range.start;
    const inEnding = elapsed >= length;
    const section = inEnding ? ending : range;
    if (!section) return;
    const position = section.start + elapsed - (inEnding ? length : 0);
    if (position >= section.end) return;
    return {buffer, choice, event: inEnding ? 'end' as const : event, position, ...section};
  }
  const duration = buffer.duration * 1000;
  const position = (offset + elapsed) % duration;
  const next = stops.findIndex(stop => stop > position);
  const start = (next > 0 ? stops[next - 1] : stops[stops.length - 1]) ?? 0;
  const end = next < 0 ? (stops[0] || duration) : stops[next];
  return {buffer, choice, event, position, start, end};
}
