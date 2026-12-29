export * from '../../src/models/reactionPlacement.mjs';
import {pick,rect} from '../../src/models/reactionPlacement.mjs';

export function forecastPoses(poses,start,cue){
  const last=Math.min(cue.lookUntil,cue.end);
  return [poses.findLast(p=>p.at<=start),...poses.filter(p=>p.at>start&&p.at<=last)];
}

export function layout(cues,s,poses,sizes,hovers=[],hands=[]){
  const paths=cues.map(()=>[]),guards=[...new Set(poses.map(p=>p.guard))];
  const avoid=s.hoverPolicy==='move'||s.hoverPolicy==='new';
  const times=new Set((s.movement==='common'?[poses[0]]:poses).map(p=>p.at));
  for(const hand of hands)times.add(hand.at);
  // Reconsider blocked groups when the exclusion ends, even for a fixed pose.
  if(avoid)for(const h of hovers){
    if(s.hoverPolicy==='move')times.add(h.start);
    if(Number.isFinite(h.end))times.add(h.end);
  }
  const changes=[...times].sort((a,b)=>a-b);
  for(const [j,at] of changes.entries()){
    const pose=poses.findLast(p=>p.at<=at);
    const masks=hands.findLast(h=>h.at<=at)?.masks??[];
    const placed=[];
    for(const [i,cue] of cues.entries()){
      if(cue.start>=(changes[j+1]??Infinity)||cue.end+235<at)continue;
      const batch=cue.behind||cue.step.f?.flash===0;
      const boxes=!batch&&s.ignorePrevious?[]:placed.filter(o=>o.behind===cue.behind&&o.end+s.avoidExitMs>cue.start);
      const path=paths[i],prior=path.at(-1)?.point;
      const size=sizes[i],start=Math.max(cue.start,at);
      const exclude=avoid&&!batch?hovers.find(h=>h.start<=start&&start<h.end)?.box:null;
      const forecast=s.movement==='forecast';
      const remaining=cue.end-start;
      const stay=forecast&&prior&&(remaining<=0||remaining<s.stillMs);
      // Keep an already valid position. Look ahead only when choosing a new
      // position, and fall back to the current pose if no common space exists.
      const now=s.movement==='common'?guards:[pose.guard];
      const hint=!prior&&!cue.link&&cue.chance?{chance:cue.chance,pair:cue.pair}:undefined;
      const find=zones=>pick(cue,size,zones,s,boxes,prior,exclude,masks,hint);
      let point;
      if(stay)point=prior;
      else if(forecast&&cue.lookUntil>start){
        const planned=forecastPoses(poses,start,cue);
        if(prior)point=find(now);
        if(planned.length>1&&(!prior||point!==prior))point=find(planned.map(p=>p.guard))??point;
        if(!prior&&!point)point=find(now);
      }else point=find(now);
      if(point!==prior)path.push({at:start,point});
      if(point)placed.push({...rect(point,size.w,size.h),behind:cue.behind,end:cue.end});
    }
  }
  return paths;
}
export function moveCount(paths){
  return paths.reduce((total,path)=>total+path.filter((step,i)=>step.point&&path[i-1]?.point).length,0);
}
