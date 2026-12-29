import cues from 'virtual:voice-index';
import { baseVoiceState, chooseBaseVoice } from './baseVoice';
import { VOICE_FACTORS, VOICE_RESTRICTIONS, HEAD_TOUCH_VOICE_RULE, VOICE_TRACKS, type VoiceEvent, type VoiceRule } from '../data/voices';

export type VoiceFacts = Record<string, number>;
type Term = { key: string; operator: string; threshold: number; priority: number };
const restrictions = Object.entries(VOICE_RESTRICTIONS);
export function voiceAllowed(facts: VoiceFacts, file: string, rule?: VoiceRule): boolean {
  return restrictions.every(([key, allowed]) => !(facts[key] > 0)
    || (allowed === 'explicit' ? rule?.when.includes(key) : allowed.includes(file)));
}
function term(token: string): Term {
  const [, key, operator = '>=', value = '1'] = /^([^<>=]+)(?:(>=|<=|=|<|>)(\d+))?$/.exec(token)!;
  const group = /^Insert[MVA]$/.test(key) ? 'inserted' : /^Intruded[MVA]$/.test(key) ? 'intruded' : key.split(':')[0];
  const position = VOICE_FACTORS.indexOf(group);
  const priority = VOICE_FACTORS.length - (position < 0 ? VOICE_FACTORS.indexOf('cause') : position);
  return {key, operator, threshold: Number(value), priority};
}
const assignments = [...Object.entries(VOICE_TRACKS),
  ...Object.keys(cues).filter(file => cues[file].headTouch.length).map(file => [file, [HEAD_TOUCH_VOICE_RULE]] as const)];
const entries = assignments.flatMap(([file, rules]) => rules.map(rule => ({
  file, rule, alternatives: rule.when.map(group => (typeof group === 'string' ? [group] : group).map(term)),
})));
function matches(t: Term, facts: VoiceFacts) {
  // A reward loaded without a battle snapshot has no gauge readings.
  if (facts[t.key] === undefined && ['HP','EP','EPReserve'].includes(t.key)) return false;
  const n = facts[t.key] ?? 0;
  switch (t.operator) {
    case '=': return n === t.threshold;
    case '<': return n < t.threshold;
    case '<=': return n <= t.threshold;
    case '>': return n > t.threshold;
    default: return n >= t.threshold;
  }
}
function strength(t: Term) {
  const threshold = t.operator.startsWith('<') || t.operator === '=' ? 100 - t.threshold : t.threshold;
  return t.priority * 10000 + threshold;
}
function compare(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? -1) - (b[i] ?? -1);
    if (difference) return difference;
  }
  return 0;
}
export interface VoiceChoice {
  file: string;
  cooldownFrom?: string | { peakEnd: string };
  rule?: VoiceRule;
  facts?: VoiceFacts;
  baseTarget?: {intensity:number; bpm:number; lufs:number};
}

export function selectBaseVoices(facts: VoiceFacts, available: (file:string, rule:VoiceRule) => boolean, previous?:number) {
  const rule: VoiceRule = {event:'base', when:facts.Fainted ? ['Fainted'] : []};
  const {target, files} = chooseBaseVoice(baseVoiceState(facts), previous,
    file => voiceAllowed(facts, file, rule) && available(file, rule));
  return {intensity:target.intensity, choices:files.map(file => ({file, rule, facts, baseTarget:target}))};
}

export function voiceConditionStrength(token: string, facts: VoiceFacts): number {
  const condition = term(token);
  return matches(condition, facts) ? strength(condition) : -Infinity;
}
export function selectVoicePool(event: VoiceEvent, facts: VoiceFacts, available: (file: string, rule: VoiceRule) => boolean): VoiceChoice[] {
  if (event === 'base') return selectBaseVoices(facts, available).choices;
  let best: number[] | undefined;
  const winners = new Map<string, VoiceChoice>();
  for (const {file, rule, alternatives} of entries) {
    if (rule.event !== event || !voiceAllowed(facts, file, rule) || !available(file, rule)) continue;
    const score: number[] = [];
    for (const group of alternatives) {
      const found = group.filter(t => matches(t, facts));
      if (!found.length) break;
      score.push(Math.max(...found.map(strength)));
    }
    if (score.length !== alternatives.length) continue;
    score.sort((a,b) => b-a);
    const diff = best ? compare(score, best) : 1;
    if (diff < 0) continue;
    if (diff > 0) { best = score; winners.clear(); }
    winners.set(file, {file, rule, facts});
  }
  return [...winners.values()];
}
