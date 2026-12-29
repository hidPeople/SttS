import { baseVoiceFormula, desireStatuses, type BaseVoiceState } from './baseVoiceFormula';
export type { BaseVoiceState, BaseDirection } from './baseVoiceFormula';
import { BASE_VOICE_PROFILES, FAINTED_BASE_VOICE, afters, epThresholds, oralProfiles, reserves, weights } from '../data/baseVoice';
import { TURN_START_VOICE_STATUSES, VOICE_RESTRICTIONS } from '../data/voices';

export { BASE_VOICE_PROFILES, FAINTED_BASE_VOICE, afters, epThresholds, oralProfiles, reserves, weights };
export const gaggedFiles = new Set(VOICE_RESTRICTIONS.Gagged);
export { desireStatuses };
export const chainStatuses = [...TURN_START_VOICE_STATUSES].reverse();
type Facts = Record<string, number>;
function highestRank(facts: Facts, ordered: readonly string[]) {
  for (let i = ordered.length - 1; i >= 0; i--) if (facts[ordered[i]] > 0) return i+1;
  return 0;
}
export function baseVoiceState(f: Facts): BaseVoiceState {
  const gagged = !!f.Gagged;
  return {
    dead:!!f.Death, fainted:!!f.Fainted, hungry:!!f.Starvation, gagged,
    mouth:f.IntrudedM ? 'intrude' : f.InsertM || (gagged && f.lastOralCard) ? 'insert' : undefined,
    oral:!!f.lastOralCard, insert:Number(!!f.InsertV)+Number(!!f.InsertA),
    intrude:Number(!!f.IntrudedV)+Number(!!f.IntrudedA), parasites:f.infested ?? 0,
    desire:highestRank(f, desireStatuses),
    turnedOn:!!f.TurnedOn, after:f.Aftershocks ?? 0,
    chain:highestRank(f, chainStatuses),
    ep:f.EP ?? 0, floor:f.EPReserve ?? 0,
  };
}
export const {targetFor, chooseBaseVoice} = baseVoiceFormula(
  {BASE_VOICE_PROFILES, FAINTED_BASE_VOICE, afters, epThresholds, oralProfiles, reserves, weights}, gaggedFiles,
);
