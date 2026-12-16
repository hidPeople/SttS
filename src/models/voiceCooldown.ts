import cues from 'virtual:voice-index';
import { BASE_VOICE_PROFILES, gaggedFiles } from './baseVoice';
import { VOICE_COOLDOWN } from '../data/voices';

type Cut = {file:string; start:number; end:number};
const releases = Object.entries(cues).flatMap(([file, track]) =>
  track.gaggedRelease.map(({start,end}) => ({file,start,end})));

export function cooldownRoute(file:string, direct:boolean) {
  const {bands,releaseThreshold,strongReleaseFile} = VOICE_COOLDOWN;
  const intensity = BASE_VOICE_PROFILES[file]?.intensity ?? 0;
  const files = bands.find(b => intensity >= b.minIntensity)?.files ?? [];
  const release = direct && gaggedFiles.has(file) && files.length
    ? releases.filter(c => c.file === strongReleaseFile ? intensity >= releaseThreshold : intensity <= releaseThreshold)
    : [];
  return {files,release};
}

/** Stay inside the selected file. A doubled breath uses two consecutive intervals. */
function breathCuts(file:string, count:number, duration:number):Cut[] {
  const track = cues[file];
  if (!track) return [];
  const stops = track.stops.filter(t => t < duration);
  stops.push(duration);
  const cuts:Cut[] = [];
  for (const start of track.starts) {
    const first = stops.findIndex(t => t > start);
    if (first < 0) continue;
    const end = stops[first + count - 1];
    if (end !== undefined) cuts.push({file,start,end});
  }
  return cuts;
}

export type CooldownOrigin = 'base' | 'ep' | 'peakEnd';

export function cooldownCuts(source:string, origin:CooldownOrigin, duration:(file:string)=>number|undefined) {
  // The ending already winds down. Use only the lightest configured band, regardless of the peak track.
  const {bands} = VOICE_COOLDOWN;
  const {files,release} = origin === 'peakEnd'
    ? {files:bands[bands.length-1]?.files ?? [], release:[]}
    : cooldownRoute(source,origin === 'base');
  const result:(Cut & {event:'gaggedRelease'|'cooldown'})[] = [];
  function append(event:'gaggedRelease'|'cooldown', pool:Cut[]) {
    if (pool.length) result.push({...pool[Math.floor(Math.random()*pool.length)],event});
  }
  append('gaggedRelease', release.filter(c => c.end <= (duration(c.file) ?? 0)));
  for (let i=0; i<files.length;) {
    const file = files[i], first = i++;
    while (files[i] === file) i++;
    const length = duration(file);
    if (length) append('cooldown',breathCuts(file,i-first,length));
  }
  return result;
}
