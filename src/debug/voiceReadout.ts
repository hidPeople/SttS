import { voiceConditionStrength, type VoiceChoice } from '../models/voiceSelection';
import type { BattleVoice } from '../platform/battleVoice';
import { BASE_VOICE_PROFILES } from '../data/baseVoice';

export function selectedVoiceConditions(choice: VoiceChoice): string[] {
  if (typeof choice.cooldownFrom === 'object') return [`絶頂終了後 ／ ${choice.cooldownFrom.peakEnd}`];
  if (choice.cooldownFrom) return [`指標 ${BASE_VOICE_PROFILES[choice.cooldownFrom].intensity} ／ ${choice.cooldownFrom}`];
  if (choice.baseTarget) {
    const t = choice.baseTarget;
    const facts = choice.facts ?? {};
    const conditions = ['Fainted','Gagged','Starvation','InsertM','IntrudedM','InsertV','InsertA','IntrudedV','IntrudedA',
      'lastOralCard','Horny','InHeat','Frustrated','DesperateToCum','TurnedOn','MultipleOrgasms','OrgasmsHell',
      'MultipleOrgasmsTorture','Aftershocks','infested','EP','EPReserve']
      .filter(key => facts[key] > 0)
      .map(key => facts[key] === 1 ? key : key+' '+Number(facts[key].toFixed(1)));
    return [`指数 ${t.intensity.toFixed(1)} ／ ${Math.round(t.bpm)} BPM ／ ${t.lufs.toFixed(1)} LUFS`, ...conditions];
  }
  if (!choice.rule || !choice.facts) return [];
  const facts = choice.facts;
  return choice.rule.when.map(group => {
    const tokens = typeof group === 'string' ? [group] : group;
    const scores = tokens.map(token => voiceConditionStrength(token, facts));
    const best = Math.max(...scores);
    return tokens.filter((_, i) => scores[i] === best).join(' / ');
  });
}

/** A cue interval may span the loop boundary. */
export function playingSection(source: BattleVoice['playback']) {
  if (!source) return;
  const {track, choice, elapsed, ending, event, offset, range, stops} = source;
  if (range) {
    const length = range.end - range.start;
    const inEnding = elapsed >= length;
    const section = inEnding ? ending : range;
    if (!section) return;
    const position = section.start + elapsed - (inEnding ? length : 0);
    if (position >= section.end) return;
    const climax = event === 'peak' && !inEnding ? range.climax : undefined;
    return {track, choice, event: inEnding ? 'end' as const : event, position, ...section, climax};
  }
  const duration = track.duration;
  const position = (offset + elapsed) % duration;
  const next = stops.findIndex(stop => stop > position);
  const start = (next <= 0 ? stops[stops.length - 1] : stops[next - 1]) ?? 0;
  const end = next < 0 ? stops[0] || duration : Math.min(stops[next], duration);
  return {track, choice, event, position, start, end, climax: undefined};
}
