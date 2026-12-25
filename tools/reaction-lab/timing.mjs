import { sequence } from './study.mjs';
import { player,drawPool } from './simulation.mjs';
import { quoteRules } from '../../src/models/quoteReaction.ts';
import { classify,features } from '../../src/models/reactionRules.ts';
import { ORGASM_BASE_FLASH_COUNT as base, ORGASM_FLASH_CYCLE_DURATION as cycle,
  PEAK_RISE_DURATION as rise,peakRiseTail,extraPeakCycle } from '../../src/models/peakTiming.ts';

export const variants=[
  {name:'定位置で交代',type:'replace',jitter:0,hold:1480,delay:0,gap:0,x:344,y:287,scale:100},
  {name:'左右に残す',type:'overlap',jitter:24,hold:1950,delay:0,gap:175,x:296,y:283,scale:95},
  {name:'同じ枠を連結',type:'join',jitter:0,hold:1710,delay:0,gap:0,x:337,y:290,scale:100},
];
export function sample(rows,{seed,rank,states,source,count,mode}){
  let n=seed;
  const rng=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  const scene=[...states];
  if(mode.startsWith('hold'))scene.push('イキ我慢');
  const solo=mode==='below'||mode==='holdBelow';
  if(solo){
    const pool=drawPool(rows,player(scene,source),{event:'被快感',peak:false,rank,source,random:rng});
    if(!pool.length)return [];
    const r=pool[Math.floor(rng()*pool.length)],f=features(r,player(scene,source).states,rank);
    return [{r,f,seed,card:classify(quoteRules,f,rng())}];
  }
  return sequence(rows,[quoteRules,quoteRules],rank,scene,false,'',rng,source)
    .slice(0,count+1).map(({r,f,seed,cards})=>({r,f,seed,card:cards[1]}));
}

// One local time axis for the two canvases, cut playback, EP markers and scrubbing.
// Here the number of peaks is a study parameter, independent of battle damage.
export function timeline(steps,cut,travel,fast=false){
  const lead=cut?cut.climax.start-cut.start:0;
  const tail=peakRiseTail(rise/2,lead-rise/2,travel);
  const peakAt=travel+rise+(fast?0:tail.extra);
  let at=peakAt;
  const events=steps.map((item,i)=>{
    const first=i===1,last=i===steps.length-1;
    const flash=first?base:item.f.flash;
    const start=i?at:0;
    const cycles=i?(fast?1:first||last?base:flash):0;
    let duration=cycles*cycle;
    if(first&&cut&&!fast){
      const end=cut.climax.end-cut.start;
      for(let j=1;j<=6;j++){
        const t=peakAt+duration;
        if(t>=end)break;
        const more=extraPeakCycle(j,cycle,{start:lead-t+travel,end:end-t+travel},travel);
        if(!more)break;
        duration+=more;
      }
    }
    if(i)at+=duration+(flash===0?120:rise+170);
    return {...item,start,duration,cycles};
  });
  return {events,peakAt,tail,lead,fast,total:Math.max(at+1000,(events.at(-1)?.start??0)+2800,cut?cut.end-cut.start:0)};
}

export function cueList(events,settings){
  const cues=[];
  for(const [i,step] of events.entries()){
    const prev=cues.at(-1);
    const start=Math.max(0,step.start+(i?settings.delay:0)+(i&&settings.after?step.duration:0));
    // Both views get the same random offset at equal amplitude.
    const offset=settings.jitter??0;
    const dx=offset*((step.seed%101)/50-1),dy=offset*((Math.floor(step.seed/101)%101)/50-1);
    if(settings.type==='join'&&prev&&!prev.link&&prev.end>start&&prev.step.card.bubble===step.card.bubble){
      prev.link=step;
      prev.joinAt=start;
      prev.end=start+settings.hold;
      continue;
    }
    if(prev&&settings.type!=='overlap')prev.end=Math.min(prev.end,start);
    if(settings.type==='overlap'&&i>=2)cues[i-2].end=Math.min(cues[i-2].end,start);
    cues.push({step,start,dx,dy,end:start+settings.hold,lane:settings.type==='overlap'?i%2:0});
  }
  return cues;
}
