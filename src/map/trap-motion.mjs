import {poolDepth} from './trap-surface.mjs';
import {trapArt} from './trap-art.mjs';
import {trapPose,departure,scale} from './trap-pose.mjs';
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

// One effect per stop. A long voice / multiple peaks may keep the actor
// suspended past the minimum hold. Cosmetic status notifications can overlap
// the walk out of the pool, but must finish before the next interaction.
export function trapStop(trap,apply,tile=false){
  const kind=trap.animation,at=tile?.84:.42;
  let art,hold=0,release=0,activated=false,done=false,leaving=false,shake=0;
  let failure;
  let pending=Promise.resolve();
  const effect=()=>{
    activated=true;
    pending=apply(value=>{shake=value;}).catch(e=>{failure=e;}).finally(()=>{done=true;shake=0;});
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
    // On a trap tile there is no second half of the road to walk up.
    // Let the water recede and the first drops fall before camera settlement.
    if(tile&&kind==='pool')return release>=680;
    return releasePose(trap,release)>=departure(kind);
  }
  function draw(actor,point,center,state,progress,elapsed,arc,walk){
    if(!kind||kind==='none')return;
    if(!art)art=trapArt(actor,kind,tile?'tile':'road');
    const ratio=point.s/scale;
    const dist=Math.hypot(point.x-center.x,point.y-center.y)/ratio;
    const before=progress<at;
    const past=leaving?Math.max(0,(progress-at)/(tile?.16:.42)):0;
    const lead=clamp(1-dist/215);
    const leavingPool=ease(release/420);
    const time=before?mix(900,holdPose(trap,0),lead):
      leaving?releasePose(trap,release)+past*1760:holdPose(trap,hold);
    const x=640+(before?-1:1)*(tile&&!before?leavingPool*200:dist);
    // Set both feet down at the contact point and blend back into the
    // real gait. In particular don't freeze a mid-step boot during a hold.
    const weight=ease(dist/53);
    const gait=resting(elapsed/2400);
    if(weight){
      gait.phase=state.phase;
      gait.amount=state.amount*weight;
      gait.feet=state.feet.map(f=>({x:f.x*weight,y:f.y*weight,lift:f.lift*weight}));
    }
    const immersion=tile?(before?clamp((83-dist)/54):1-leavingPool):poolDepth(walk);
    const frame=trapPose(kind,time,'hug',{x,immersion,state:gait,shake:shake*(trap.tremor??100)/100,cough:(trap.coughDegrees??21)/21});
    if(kind==='pool'&&!tile)frame.roadArc=arc;
    frame.wetTime=!leaving||trap.wetMs===0?7000:4500+Math.max(0,release-180)*1450/(trap.wetMs??850);
    frame.clock=elapsed;
    art.draw(time,frame,point,center,ease((progress-(tile?.63:0))/.08)*(1-ease((progress-(tile?.93:.72))/(tile?.07:.28))));
  }
  return {at,draw,advance,walk:dt=>{release+=dt;},finish:async()=>{await pending;if(failure)throw failure;},dispose:()=>art?.dispose()};
}
