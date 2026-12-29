import { RIBBON_HUD } from '../data/ui';
import type { EpResidueSnapshot } from '../models/battleSave';
export const clamp=(n: number): number=>Math.max(0,Math.min(1,n));
export const mix=(a: number,b: number,t: number): number=>a+(b-a)*t;
const ease=(n: number): number=>{const t=clamp(n);return t*t*(3-2*t);};
const flex=RIBBON_HUD.epFlex;
// Time in seconds, sample across the liquid edge from 0 through 8.
export const liquidWave = (time:number, sample:number) => Math.sin(time*3.4 + sample*.55)*1.4;
export interface BaseRhythm { bpm:number; intensity:number; elapsed:number }

// A band ends at the furthest point reached during its turn. New liquid
// replaces older bands from the left. Delayed frames retain the old array.
export interface ResidueBand { end:number; age:number; from:number; to:number }
export interface Residue { wet:number; bands:readonly ResidueBand[]; fade:number }
export function residueAlpha(band:ResidueBand,fade:number):number {
  return fade>=1?band.to:mix(band.from,band.to,ease(fade));
}
export function ageResidue(trace:Residue,turns:number):ResidueBand[] {
  const {fresh,faded,faint}=RIBBON_HUD.epResidue;
  const result:ResidueBand[]=[];
  function add(end:number,age:number,from:number){
    const previous=result[result.length-1];
    if(end<=(previous?.end??0))return;
    const to=age<=1?fresh:age===2?faded:faint;
    if(previous && previous.age===age && previous.from===from)previous.end=end;
    else result.push({end,age,from,to});
  }
  add(trace.wet,Math.min(3,turns),fresh);
  for(const band of trace.bands)add(band.end,Math.min(3,band.age+turns),residueAlpha(band,trace.fade));
  return result;
}

// One compression per audible beat. Sample the current base clip, not the delayed EP history.
export function idleCompression(beat?:BaseRhythm):number {
  if(!beat || beat.bpm<=0)return 0;
  const phase=(beat.elapsed*beat.bpm/60000)%1;
  const wave=phase<.38?ease(phase/.38):1-ease((phase-.38)/.62);
  const {slow,fast,fastBpm}=flex.idleTempo;
  const amplitude=mix(flex.idleMin,flex.idleMax,clamp(beat.intensity/100));
  return amplitude*mix(slow,fast,clamp(beat.bpm/fastBpm))*wave;
}

// A non-peak hit releases its pressure as the fill decelerates. Measure the
// actual damage, independently of max EP, heart count and the animated width.
export function damageBend(progress:number,damage:number):number {
  if(damage<=0||progress<=0||progress>=1)return 0;
  const strength=flex.rise*.8*mix(1/3,1,clamp((damage-1)/8));
  return -strength*(progress<.4?ease(progress/.4):ease((1-progress)/.6));
}

// Signed bend: negative narrows the bar, positive expands it. The tail follows
// the exact forward / retreat / forward passes of the width tween.
export function riseBend(progress:number,tail?:{duration:number;extra:number;pass:number}):number {
  if(!tail)return -flex.rise*ease(progress);
  const {duration,extra,pass}=tail;
  if(!pass)return -flex.rise;
  const ms=duration*progress;
  const travel=Math.min(ms,extra);
  const pressure=travel<=pass?1:ease(Math.abs(travel/pass-2));
  const release=ease((ms-extra)/(duration-extra));
  const twitch=Math.sin(Math.PI*travel/flex.tremorPeriod)**2;
  const held=travel<=pass?flex.rise+flex.tremor*twitch:
    travel<=2*pass?(flex.rise+flex.tremor*Math.sin(Math.PI*pass/flex.tremorPeriod)**2)*pressure:
    (flex.rise+flex.tremor*twitch)*pressure;
  return -mix(held,flex.rise,release);
}
export function flashBend(alpha:number,pulses:0|1|2):number {
  if(pulses===0)return 1;
  const phase=clamp((1-alpha)/.65);
  return 1-flex.flashDip*(pulses===2?Math.sin(phase*Math.PI)**2:ease(phase));
}

// The two pressure peaks align with the middle of each stream.
export function ejectionBend(elapsed:number):number {
  const [first,second]=RIBBON_HUD.enemyPulses;
  const t=first.start+elapsed/RIBBON_HUD.enemyReleaseDuration;
  const a=(first.start+first.end)/2,b=(second.start+second.end)/2;
  if(t<a)return -flex.firstEjection*ease((t-first.start)/(a-first.start));
  if(t<second.start)return -mix(flex.firstEjection,flex.betweenEjections,ease((t-a)/(second.start-a)));
  if(t<b)return -mix(flex.betweenEjections,1,ease((t-second.start)/(b-second.start)));
  return ease((t-b)/(1-b))-1;
}
export interface Outlet { position: number; delay: number; cycle: number; radius: number; drift: number }
export function outletMouth(outlet:Outlet,w:number,floor:number,liquid=true) {
  const min=w*clamp(floor),radius=Math.min(outlet.radius,(w-min)/3)*(liquid?1:.85);
  const margin=Math.min(radius*1.6,(w-min)/2);
  return {x:mix(min+margin,w-margin,outlet.position),radius};
}
interface RimMark { x:number; radius:number }
interface RimDrop extends RimMark {
  height:number; drift:number; target:number; moveFraction:number; falls:boolean; retained:boolean;
}
export interface RimState {
  marks:readonly RimMark[]; drops:readonly RimDrop[]; start:number;
  release?:{duration:number; outward:number; pan:number};
}
const rim=RIBBON_HUD.epRim;
function planRimDrop(drop:RimMark & {height:number;drift:number},w:number,retained:boolean,random:()=>number):RimDrop {
  const distance=Math.abs(drop.x-w/2);
  // Reaching the middle 40% breaks the neck. In the outermost 10% on
  // either side, put the 30th percentile of travel exactly at that boundary.
  const reach=w*.20;
  const min=w*rim.travel[0],max=w*rim.travel[1];
  const threshold=Math.min(max,Math.max(min,reach,distance-reach));
  const roll=random();
  const budget=roll<.30?mix(min,threshold,roll/.30):mix(threshold,max,(roll-.30)/.70);
  const travel=Math.min(distance*(.78+.20*random()),budget);
  const target=drop.x-Math.sign(drop.x-w/2)*travel;
  const moveFraction=(.12+.86*travel/max)*(.85+.15*random());
  return {...drop,target,moveFraction,falls:distance-travel<=reach,retained};
}
export function settleRim(state:RimState,w:number,random=Math.random):RimState {
  if(!state.release)return state;
  const drops=state.drops.filter(d=>!d.falls).map(d=>planRimDrop({...d,x:d.target},w,true,random));
  return {marks:state.marks,drops,start:state.start};
}
export function createSoakedRim(w:number,random=Math.random):RimState {
  const {radius,drift}=RIBBON_HUD.playerDrain;
  const margin=radius[1]*1.6;
  // Jitter one mark in each slice so that even the closest pair stay distinct.
  const marks=Array.from({length:20},(_,i)=>({
    x:mix(margin,w-margin,(i+.1+.8*random())/20),
    radius:mix(radius[0],radius[1],random()),
  }));
  const pool=marks.slice();
  const drops=Array.from({length:4},()=>{
    const [mark]=pool.splice(Math.floor(random()*pool.length),1);
    return planRimDrop({...mark,drift:mix(drift[0],drift[1],random()),
      height:mix(rim.height[0],rim.height[1],random())},w,false,random);
  });
  return {marks,drops,start:-rim.appearMs};
}
export function restoreRim(saved:EpResidueSnapshot,w:number):RimState|undefined {
  if(!saved.marks?.length&&!saved.drops?.length)return undefined;
  const marks=(saved.marks??[]).map(m=>({...m,x:m.x*w}));
  const drops=(saved.drops??[]).map(d=>planRimDrop({...d,x:d.x*w},w,false,Math.random));
  return {marks,drops,start:-rim.appearMs};
}
export function stainRim(previous:RimState|undefined,outlets:Outlet[],w:number,floor:number,clock:number,leaveDrops:boolean,random=Math.random):RimState {
  const marks=previous?.marks.slice()??[];
  const drops=leaveDrops&&previous?settleRim(previous,w,random).drops.filter(d=>d.retained):[];
  for(const outlet of outlets){
    const {x,radius}=outletMouth(outlet,w,floor);
    if(!radius)continue;
    // Merge subpixel repeats to bound the permanent layer even in long battles.
    if(!marks.some(mark=>Math.abs(mark.x-x)<1))marks.push({x,radius});
    if(leaveDrops) drops.push(planRimDrop({x,radius,drift:outlet.drift,height:mix(rim.height[0],rim.height[1],random())},w,false,random));
  }
  // Intermediate stains must not restart or settle the previous hanging drops.
  if(!leaveDrops&&previous)return marks.length===previous.marks.length?previous:{...previous,marks};
  return {marks,drops,start:clock};
}
export function rimDropPose(drop:RimDrop,w:number,elapsed:number,outward:number,release?:RimState['release']){
  const duration=release?release.duration*drop.moveFraction:0;
  const movement=release?ease(elapsed/duration):0;
  const fall=release&&drop.falls?clamp((elapsed-duration)/rim.fallMs):0;
  const pull=drop.falls?movement:movement*(1-ease((elapsed-duration)/(rim.fallMs*.5)));
  const side=Math.sign(drop.x-w/2);
  const shift=Math.min(rim.outward*(release?.outward??outward),Math.max(0,Math.min(drop.x,w-drop.x)-drop.radius));
  const x=mix(drop.x+side*shift,drop.target,movement)+drop.drift*fall;
  const pan=drop.retained?1:release?.pan??clamp(elapsed/rim.appearMs);
  return {x,pan:ease(pan),pull,fall};
}
export function createPlayerOverflow(random=Math.random): Outlet[] {
  const s=RIBBON_HUD.playerDrain,between=(r: number[])=>mix(r[0],r[1],random());
  return Array.from({length:Math.max(1,Math.floor(s.outletCount))},(_,i)=>({
    position:1-(1-(i+random())/s.outletCount)**s.rightBias,
    delay:between(s.delay),cycle:Math.max(.01,between(s.cycle)),radius:between(s.radius),drift:between(s.drift),
  }));
}

// Include the trailing spray in the end time. The first stream starts at MAX.
const sprayTail = 0.11;
const pulseMs = (position: number) =>
  (position - RIBBON_HUD.enemyPulses[0].start) * Math.max(1, RIBBON_HUD.enemyReleaseDuration);
export const enemyPulseTimes = RIBBON_HUD.enemyPulses.map(({start, end}) => ({
  startMs: pulseMs(start),
  endMs: pulseMs(clamp(end + sprayTail)),
}));

export function enemyRelease(elapsed: number): { value: number; pulses: {progress: number}[]; complete: boolean } {
  const p=clamp(RIBBON_HUD.enemyPulses[0].start+elapsed/Math.max(1,RIBBON_HUD.enemyReleaseDuration));
  let value=1,previous=1;
  const pulses: {progress: number}[]=[];
  for(const pulse of RIBBON_HUD.enemyPulses){
    value-=(previous-pulse.remaining)*ease((p-pulse.start)/Math.max(.001,pulse.end-pulse.start));
    if(p>=pulse.start&&p<pulse.end+sprayTail)pulses.push({progress:(p-pulse.start)/(pulse.end-pulse.start+sprayTail)});
    previous=pulse.remaining;
  }
  return {value:clamp(value),pulses,complete:p>=1};
}
