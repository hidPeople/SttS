import {poolDepth,tileDepth} from './trap-surface.mjs';
import {trapArt} from './trap-art.mjs';
import {trapPose,departure,scale} from './trap-pose.mjs';
import {weakGait} from './rest-poses.mjs';
import {resting} from './walker/sequence.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,p)=>a+(b-a)*p;

// Canonical pose times belong to the cut-paper rig. Playback can stretch
// individual intervals without changing the walk, or the game's effect clock.
export function releasePose(trap,elapsed){
  if(trap.animation!=='vine')return departure(trap.animation);
  let from=3530;
  for(const [duration,to] of [[20,3550],[trap.fallMs??245,3795],[trap.sitMs??925,4720],[trap.riseMs??770,5490],[140,5630]]){
    if(elapsed<duration)return mix(from,to,elapsed/duration);
    elapsed-=duration;
    from=to;
  }
  return from;
}
export function holdPose(trap,elapsed){
  const p=clamp(elapsed/Math.max(1,trap.holdMs));
  if(trap.animation==='mist')return mix(2010,4080,p);
  if(trap.animation==='pool')return mix(2110,4080,p);
  return mix(2170,3530,p);
}

// Keep the feet on the existing route and fade back into its stride at handoff.
function stumble(frame,state,time,u,percent){
  if(time<=0||!percent)return;
  const amount=percent/100*(1-ease((u-.75)/.25));
  if(amount>0){
    const walk=weakGait(state,time,u,amount);
    frame.j=walk.j;
    frame.front=walk.front;
  }
  frame.reaction=Math.max(frame.reaction,amount);
  frame.grimace=false;
  frame.breath=true;
  frame.weak=true;
}

// At a tile, finish the hit and park the rig. Departure must never call
// apply() again, including when this pose is reconstructed after a load.
const seated=4720;
const waitTime=kind=>kind==='vine'?seated:departure(kind);
function tilePoint(point,center,immersion){
  return {...point,y:mix(point.y,center.y,ease(immersion*3))};
}
export function waitAtTrap(trap,actor,base,art,weak=100){
  const kind=trap?.animation;
  if(!kind||kind==='none')return;
  art??=trapArt(actor,kind,'tile');
  let elapsed=0,origin=base,alpha=1;
  const riseMs=kind==='vine'?(trap.riseMs??770)+140:0;
  function idle(pos=origin,opacity=alpha){
    origin=pos;alpha=opacity;
    const now=performance.now(),time=waitTime(kind);
    const frame=trapPose(kind,time,'hug',{x:640,immersion:1,state:resting(now/2400)});
    frame.clock=now;
    frame.opacity=opacity;
    frame.wetTime=7000;
    art.draw(time,frame,{...pos,s:pos.s*1.13},pos,opacity);
  }
  idle();
  return {
    clean:art.clean,idle,
    prepare(dt){
      const left=Math.max(0,riseMs-elapsed);
      elapsed+=dt;
      return Math.max(0,dt-left);
    },
    walk(point,center,state,progress,now,hasNextTrap){
      const time=elapsed<riseMs?releasePose(trap,20+(trap.fallMs??245)+(trap.sitMs??925)+elapsed)
        :departure(kind)+progress/.84*1760;
      const out=elapsed-riseMs;
      const immersion=kind==='pool'?tileDepth(Math.abs(point.x-center.x)):0;
      const frame=trapPose(kind,time,'hug',{x:640,immersion,state});
      if(kind==='vine')stumble(frame,state,out,progress/(hasNextTrap?.25:.84),weak);
      frame.clock=now;
      frame.wetTime=trap.wetMs===0?7000:4500+Math.max(0,out-180)*1450/(trap.wetMs??850);
      art.draw(time,frame,tilePoint(point,center,immersion),center,hasNextTrap?1:1-ease((progress-.1)/.49));
      return progress>=(hasNextTrap?.25:.84);
    },
    dispose:foot=>art.dispose(foot)
  };
}

// One effect per stop. A long voice / multiple peaks may keep the actor
// suspended past the minimum hold. Cosmetic status notifications can overlap
// the walk out of the pool, but must finish before the next interaction.
export function trapStop(trap,apply,tile=false,weak=100){
  const kind=trap.animation,at=tile?.84:.42;
  let art,hold=0,release=0,activated=false,done=false,leaving=false,shake=0;
  let failure,peakTime,walkTime=0;
  let pending=Promise.resolve();
  const effect=()=>{
    activated=true;
    pending=apply(value=>{shake=value;},()=>{peakTime=hold;}).catch(e=>{failure=e;}).finally(()=>{done=true;shake=0;});
  };
  function advance(dt){
    if(!activated)effect();
    hold+=dt;
    if(kind==='none'||!kind)return done;
    if(!leaving){
      if(hold<trap.holdMs||(!done&&(kind!=='pool'||trap.effect.ep)))return false;
      leaving=true;
    }
    release+=dt;
    return releasePose(trap,release)>=(tile?waitTime(kind):departure(kind));
  }
  function draw(actor,point,center,state,progress,elapsed,arc,walk,surface,now){
    if(!kind||kind==='none')return;
    if(!art)art=trapArt(actor,kind,tile?'tile':'road',surface);
    const ratio=point.s/scale;
    const dist=Math.hypot(point.x-center.x,point.y-center.y)/ratio;
    const before=progress<at;
    const past=leaving?Math.max(0,(progress-at)/(tile?.16:.42)):0;
    const lead=clamp(1-dist/215);
    const time=before?mix(900,holdPose(trap,0),lead):
      leaving?tile?Math.min(waitTime(kind),releasePose(trap,release))
        :releasePose(trap,release)+past*1760:holdPose(trap,hold);
    const x=640+(before?-1:1)*dist;
    // Set both feet down at the contact point and blend back into the
    // real gait. In particular don't freeze a mid-step boot during a hold.
    const weight=ease(dist/53);
    const gait=resting(elapsed/2400);
    if(weight){
      gait.phase=state.phase;
      gait.amount=state.amount*weight;
      gait.feet=state.feet.map(f=>({x:f.x*weight,y:f.y*weight,lift:f.lift*weight}));
    }
    const immersion=kind!=='pool'?0:tile?tileDepth(Math.abs(point.x-center.x)):poolDepth(walk);
    const frame=trapPose(kind,time,'hug',{x,immersion,state:gait,shake:shake*(trap.tremor??100)/100,cough:(trap.coughDegrees??21)/21});
    if(kind==='vine'){
      if(!tile&&past>0)stumble(frame,gait,walkTime,past,weak);
      if(peakTime!==undefined)frame.peakElapsed=hold-peakTime;
    }
    if(kind==='pool'&&!tile)frame.roadArc=arc;
    frame.wetTime=tile||!leaving||trap.wetMs===0?7000:4500+Math.max(0,release-180)*1450/(trap.wetMs??850);
    frame.clock=now;
    art.draw(time,frame,tile?tilePoint(point,center,immersion):point,center,tile?1:1-ease((progress-.72)/.28));
  }
  function park(actor,base){
    if(tile&&art)return waitAtTrap(trap,actor,base,art,weak);
  }
  return {at,tile,draw,advance,park,walk:dt=>{release+=dt;walkTime+=dt;},finish:async()=>{await pending;if(failure)throw failure;},dispose:()=>art?.dispose()};
}
