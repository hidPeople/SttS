import { sequence } from './study.mjs';
import { HOLD_PULSE_MS } from '../../src/models/epHold.ts';
import { player,drawPool } from './simulation.mjs';
import { quoteRules,peakJoinChance,scenarioStatuses } from '../../src/models/quoteReaction.ts';
import { classify,features } from '../../src/models/reactionRules.ts';
import {cardHoverPose} from '../../src/models/cardHover.ts';
import {reactionLine,peakHandoffMs} from '../../src/models/reactionLayout.ts';
import {CARD_HEIGHT} from '../../src/ui/cardPresentation.ts';
import {PLAYER_STATUS_HUD_LAYOUT as hud} from '../../src/data/ui.ts';
import { ORGASM_BASE_FLASH_COUNT as base, ORGASM_FLASH_CYCLE_DURATION as cycle,
  PEAK_RISE_DURATION as rise,peakRiseTail,extraPeakCycle } from '../../src/models/peakTiming.ts';

export const hoverTop=level=>{
  const pose=cardHoverPose(0,1,level,CARD_HEIGHT);
  return pose.y-CARD_HEIGHT*pose.scale/2;
};
import basePlacement from '../../src/data/reactionPlacement.json';
import { canJoin,batchDelay,tuningKeys } from '../../src/models/reactionTuning.mjs';
const automatic={
  ...Object.fromEntries(tuningKeys.map(k=>[k,basePlacement.placement[k]])),
  type:'auto',scale:50,transparent:0,join:true,life:'seconds',hold:2200,keep:3,delay:0,after:false,
  left:0,right:378,top:hud.y+hud.iconSize/2,bottom:720,face:55,body:100,horizontalBodyScale:100,log:49,behind:true,moveMs:180,
  faceUp:0,split:false,horizontalBody:'overlapVac',bodyGuard:90,batchBodyGuard:75,behindUsesSpill:true,behindSameRight:true,behindIgnoreLog:true,
  spillLeft:0,spillRight:0,spillTop:0,spillBottom:0,
  hoverPolicy:'overlap',ignorePrevious:false,stillMs:500,
};
export const variants=typeof __STUDIO__!=='undefined'&&__STUDIO__?[]:[
  {name:'定位置で交代',type:'replace',jitter:0,hold:1480,delay:0,gap:0,x:344,y:287,scale:100},
  {name:'左右に残す',type:'overlap',jitter:24,hold:1950,delay:0,gap:175,x:296,y:283,scale:95},
  {name:'同じ枠を連結',type:'join',jitter:0,hold:1710,delay:0,gap:0,x:337,y:290,scale:100},
  {...automatic,name:'自動配置 Ⅰ',movement:'common'},
  {...automatic,name:'自動配置 Ⅱ',movement:'follow'},
];
export function sample(rows,{seed,rank,states,source,count,mode,defeatSilence}){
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
  const steps=sequence(rows,[quoteRules,quoteRules],rank,scene,false,'',rng,source,Math.max(2,count-9))
    .slice(0,count+1).map(({r,f,seed,cards})=>({r,f,seed,card:cards[1]}));
  if(defeatSilence&&steps.length>1&&!scene.includes('イキ我慢')){
    const i=Math.max(1,steps.length-2);
    const fatal=steps[i],pool=drawPool(rows,player(fatal.f.scenario,source),{event:'HP0直前',source});
    // Preserve the original flash/pose sequence; these lines bypass automatic style selection.
    const fixed=(step,row,priority)=>{
      step.priority=priority;
      step.r={...step.r,text:row.text};
      step.card={...row.fixed};
    };
    fixed(fatal,pool[Math.floor(rng()*pool.length)],'fatal');
    if(steps[i+1])fixed(steps[i+1],defeatSilence,'silent');
  }
  return steps;
}

// The comparison scene has no HP simulation. Use the end of the fatal flash
// as the damage instant, even when a batch line begins at the start of the flash.
export function defeatPlayback(track,ui,handoffMs){
  const fatal=track.events.find(e=>e.priority==='fatal');
  if(!fatal)return;
  track.zeroAt=fatal.start+fatal.duration;
  const quoteAt=e=>e.start+(e.f.flash===0?0:e.duration);
  const first=quoteAt(fatal);
  track.fixed=track.events.filter(e=>e.priority).map(e=>{
    const start=e===fatal?first:Math.max(quoteAt(e),first+peakHandoffMs(ui.thoughtLeadMs,handoffMs));
    const line={...reactionLine(e.card.bubble,e.r.text),cry:e.card.cry==='normal'?undefined:e.card.cry};
    return {line,start,end:start+ui.touchMs,seed:e.seed};
  });
  if(track.fixed.length>1)track.fixed[0].end=Math.min(track.fixed[0].end,track.fixed[1].start);
  track.total=Math.max(track.total,track.fixed.at(-1).end+300);
}

// One local time axis for the two canvases, cut playback, EP markers and scrubbing.
// Here the number of peaks is a study parameter, independent of battle damage.
export function timeline(steps,cut,travel,fast=false){
  const lead=cut?cut.climax.start-cut.start:0;
  const tail=peakRiseTail(rise/2,lead-rise/2,travel);
  const peakAt=travel+rise+(fast?0:tail.extra);
  let at=peakAt;
  const events=steps.map((item,i)=>{
    if(i && item.f.outcome==='イキ我慢発動'){
      at+=HOLD_PULSE_MS;
      return {...item,start:peakAt,peakNo:0,holdPulse:true,duration:HOLD_PULSE_MS,cycles:0};
    }
    const first=i===1,last=i===steps.length-1;
    const flash=first?base:item.f.flash;
    const start=i?at:0;
    const cycles=i?(fast?1:first||last||item.priority==='fatal'?base:flash):0;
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

// The selected hit retains its original voice envelope and flash sequence.
export function cardRun(baseTrack,rows,options,pools){
  const peak=['peak','stored'].includes(options.mode);
  const keep=peak&&options.keepHover;
  const uses=keep?[1050]:[1050,2500,3950],hitAt=uses.at(-1);
  // An open-ended hover must outlast the longest visible cue, even after
  // changing its lifetime in the middle of playback.
  const hovers=(keep?[hitAt,Infinity]:uses).map((end,i)=>{
    const start=i?uses[i-1]+(keep?270:430):0;
    const pool=pools[keep?(i?2:3):i===2&&peak?2:i?1:0];
    return {start,end,seed:options.seed+i,line:pool[(options.seed+i)%pool.length]};
  });
  const lead=uses.slice(0,-1).map((start,i)=>{
    const seed=options.seed+101*(i+1);
    const step=sample(rows,{...options,seed,rank:2,mode:'below',states:i?[...options.states,'Aroused']:options.states})[0];
    return {...step,use:i+1,start,peakNo:0,duration:0,cycles:0};
  });
  const events=lead.concat(baseTrack.events.map((step,i)=>({...step,use:i?0:uses.length,peakNo:step.peakNo??i,start:hitAt+step.start})));
  // Example with a fixed reserve. Leave one extra point after the last peak.
  const reserve=keep?8:undefined;
  const gain=keep?(10-reserve)*(events.length-1)+1:undefined;
  return {...baseTrack,events,hitAt,hovers,reserve,gain,total:baseTrack.total+hitAt,peakAt:baseTrack.peakAt+hitAt};
}

// End the speech animation without ending the card hover (which would consume the card).
export function hoverCutoff(track,policy){
  if(policy!=='hide')return Infinity;
  return track.events.find(e=>e.peakNo===1)?.start??Infinity;
}

export function playbackEp(track,time,peak,number,rise,below){
  if(track.reserve!=null){
    const floor=track.reserve/10;
    if(!number)return floor+rise*(1-floor);
    const progress=Math.min(1,(time-peak.start)/Math.max(1,peak.duration));
    const next=number===track.events.length-1?floor+.1:1;
    // Batch entries have no flash interval. Keep the bar at the upper end.
    if(!peak.duration)return next;
    return progress<.5?1-(1-floor)*progress*2:floor+(next-floor)*(progress*2-1);
  }
  const initial=track.hovers?.slice(0,2).reduce((v,h)=>v+.2*Math.min(1,Math.max(0,(time-h.end)/400)),.2)??.32;
  return !number?initial+rise*((below?.8:1)-initial):1-.68*Math.max(0,1-(time-peak.start)/Math.max(peak.duration,1));
}

export function cueList(events,settings){
  if(settings.type==='auto')return automaticCues(events,settings);
  const cues=[];
  for(const [i,step] of events.entries()){
    if(step.priority)break;
    const prev=cues.at(-1);
    const peak=step.peakNo??i;
    const start=Math.max(0,step.start+(peak?settings.delay:0)+(peak&&settings.after?step.duration:0));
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

export function portraitReturnAt(events,i){
  const step=events[i];
  const at=step.start+((step.peakNo??i)?step.duration:650);
  return at>step.start&&at<(events[i+1]?.start??Infinity)?at:step.start;
}

// Bound the forecast by the action timeline, not the caption's display delay.
// A hit can lead directly to the first peak, but never to the next card use.
function forecastEnd(events,i){
  const step=events[i],next=events[i+1];
  if((step.peakNo??i)===0&&next&&(next.peakNo??i+1)===1)return next.start;
  return portraitReturnAt(events,i);
}

function automaticCues(events,s){
  const cues=[];
  for(const [i,step] of events.entries()){
    if(step.priority)break;
    const behind=s.behind&&step.f.flash===0;
    const start=Math.max(0,step.start+((step.peakNo??i)?s.delay+(s.after?step.duration:0):0));
    const end=s.life==='seconds'?start+s.hold:Infinity;
    const lookUntil=forecastEnd(events,i);
    const prev=cues.at(-1);
    if(prev && canJoin(s,start-prev.start,behind,prev.step.f.flash,step.f.flash)&&!prev.link&&prev.end>start&&prev.behind===behind&&prev.step.card.bubble===step.card.bubble){
      const joinAt=behind?prev.start+batchDelay(s,start-prev.start):start;
      Object.assign(prev,{link:step,joinAt,end:end+(joinAt-start),lookUntil});
      continue;
    }
    // Count visible groups. The second lobe refreshes a group, it doesn't evict it.
    if(s.life==='count'&&cues.length>=s.keep)cues[cues.length-s.keep].end=start;
    const next=events[i+1];
    const cue={step,start,end,behind,lookUntil};
    if(s.predictJoin && !behind && canJoin(s,0,false,step.f.flash,1)){
      const chain=['MultipleOrgasmsTorture','OrgasmsHell','MultipleOrgasms'].find(id=>next?.f.scenario?.includes(scenarioStatuses[id]));
      cue.chance=next?.f.flash&&!next.priority?peakJoinChance(step.card.bubble,{
        first:step.f.flash==null,flash:next.f.flash,rank:next.f.triggerBand??step.f.band??1,chain,
        stored:!!next.f.scenario?.includes('我慢値あり'),mayRelease:chain==='MultipleOrgasms'
      }):'none';
    }
    cues.push(cue);
  }
  return cues;
}
