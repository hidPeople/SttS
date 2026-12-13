import { BASE_VOICE_PROFILES, FAINTED_BASE_VOICE, afters, epThresholds, oralProfiles, reserves, weights } from '../data/baseVoice';
import { TURN_START_VOICE_STATUSES, VOICE_RESTRICTIONS } from '../data/voices';

export { BASE_VOICE_PROFILES, FAINTED_BASE_VOICE, afters, epThresholds, oralProfiles, reserves, weights };
export const gaggedFiles = new Set(VOICE_RESTRICTIONS.Gagged);
export const desireStatuses = ['Horny','InHeat','Frustrated','DesperateToCum'] as const;
export const chainStatuses = [...TURN_START_VOICE_STATUSES].reverse();
export interface BaseVoiceState {
  dead?:boolean; fainted?:boolean; hungry:boolean; gagged:boolean; mouth?:'insert'|'intrude'; oral:boolean;
  insert:number; intrude:number; parasites:number; desire:number; turnedOn:boolean;
  after:number; chain:number; ep:number; floor:number;
}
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
export function targetFor(s: BaseVoiceState) {
  const residue=s.after;
  const afterBand = afters.filter(minimum => residue >= minimum).length - 1;
  const desire=Math.max(weights.desire[s.desire],s.turnedOn?weights.turnedOn:0);
  if(s.hungry){
    const w=weights.starvation;
    const baseIntensity=Math.min(w.max-w.afterBonus,w.base[s.insert]+desire*w.desireGain);
    const intensity=baseIntensity+(residue>0?w.afterBonus:0);
    const lufs=-38+Math.max(0,intensity-28)*0.32+Math.min(3,desire*0.3);
    return {intensity,bpm:w.bpm[s.insert],lufs};
  }
  const load=s.insert*weights.insertion+s.intrude*weights.intrusion+
    weights.parasiteCap*s.parasites/(s.parasites+weights.parasiteHalf);
  const epBoost=Math.max(weights.epBonus[s.ep>=epThresholds[2]?2:s.ep>=epThresholds[1]?1:0],
    weights.floorBonus[s.floor>=reserves[2]?2:s.floor>=reserves[1]?1:0]);
  const strongMotion=Math.max(0,load-1);
  const physical=28*Math.min(1,load)+strongMotion*(22+Math.min(2,residue)*6);
  const oral=s.gagged&&s.mouth==='insert'&&s.oral;
  const oralBand=Math.max([0,2,4,4,5][s.desire],Number(!!s.turnedOn),residue>=2?3:Number(residue>0));
  const mouthTarget=oral?oralProfiles[oralBand]:null;
  const motion=Math.min(1,load),extraMotion=Math.min(1,strongMotion);
  const chain=weights.chain[s.chain]+weights.chainMotion[s.chain]*Math.sqrt(motion)
    +weights.chainSecond[s.chain]*extraMotion;
  const residualBoost=s.chain===2?Math.min(1,residue/10):s.chain===3?Math.min(1,residue/20):0;
  const sustained=weights.chain[s.chain]+residualBoost*weights.chainResidual[s.chain]
    +residualBoost*(s.chain===2?3:2)*load;
  const body=Math.max(weights.after[afterBand],chain,sustained,physical);
  const stronger=Math.max(body,desire);
  const blend=weights.blendGain*Math.max(0,1-stronger/weights.blendLimit)**2;
  const combined=stronger+blend*Math.min(body,desire);
  const main=Math.max(combined,mouthTarget?mouthTarget[0]:s.gagged?30:0);
  const intensity=Math.min(100,Math.max(s.ep>=epThresholds[2]?weights.epBreath:0,main>0?main+epBoost*Math.max(0,1-main/60):0));
  const oralDominates=mouthTarget&&!s.insert&&!s.intrude&&!s.chain&&residue<6;
  const bpm=oralDominates?mouthTarget[1]:
    Math.min(170,36+load*24+[0,30,8,2][s.chain]*(1+load)+(s.gagged?12:0));
  const lufs=oralDominates?mouthTarget[2]:Math.min(-22,-43+intensity*0.245+
    weights.desireLoudness*desire/weights.desire[weights.desire.length-1]);
  return {intensity,bpm,lufs};
}

const candidates = Object.entries(BASE_VOICE_PROFILES).flatMap(([file, profile]) => {
  const required = new Set(Array.isArray(profile.requires) ? profile.requires : [profile.requires]);
  return profile.bpm !== null && !required.has('eventOnly') ? [{...profile, file, bpm:profile.bpm, required}] : [];
});

export type BaseDirection = 'none' | 'up' | 'down';
export function chooseBaseVoice(state: BaseVoiceState, previous?: number | BaseDirection,
  available: (file:string) => boolean = () => true) {
  const target = targetFor(state);
  let files: string[] = [];
  if (state.dead || state.fainted || target.intensity === 0) {
    if (!state.dead && state.fainted && (!state.gagged || gaggedFiles.has(FAINTED_BASE_VOICE)) && available(FAINTED_BASE_VOICE)) files.push(FAINTED_BASE_VOICE);
    return {target, files};
  }
  let best = Infinity;
  for (const track of candidates) {
    if (gaggedFiles.has(track.file) !== state.gagged || !available(track.file)) continue;
    if (state.hungry && track.intensity > weights.starvation.max) continue;
    if (track.required.has('starvation') && !state.hungry) continue;
    if (track.required.has('maxDesire') && state.desire !== desireStatuses.length) continue;
    if ((track.required.has('mouthInsertion') || track.required.has('oralCard')) && state.mouth !== 'insert') continue;
    if (track.required.has('oralCard') && !state.oral) continue;
    const distance = Math.abs(track.intensity-target.intensity)/5 + Math.abs(Math.log2(track.bpm/target.bpm))
      + Math.abs(track.lufs-target.lufs)/5;
    const band = Math.round(distance*2);
    if (band < best) { best = band; files = []; }
    if (band === best) files.push(track.file);
  }
  const direction = typeof previous !== 'number' ? previous
    : target.intensity > previous ? 'up' : target.intensity < previous ? 'down' : 'none';
  if (files.length > 1 && (direction === 'up' || direction === 'down')) {
    const indices = files.map(file => BASE_VOICE_PROFILES[file].intensity);
    const preferred = direction === 'up' ? Math.min(...indices) : Math.max(...indices);
    files = files.filter((_, i) => indices[i] === preferred);
  }
  return {target, files};
}
