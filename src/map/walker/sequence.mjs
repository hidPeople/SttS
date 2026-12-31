import {along} from '../road-curve.mjs';

// Logical pixels per puppet unit, before applying the map's actor scale.
export const unit=176/1536;
export const idleMs=80, idleFrames=40;
const stride=356, steepStride=224, stepMs=150;
const clamp=t=>Math.min(1,Math.max(0,t));
const mix=(a,b,t)=>a+(b-a)*t;

// Measure the Bézier in both projections. A camera pan can stretch or flatten
// a road. Bound each interval in both views, never using the screen-space
// displacement of the actor (which is nearly zero as the camera catches up).
export function routeSteps(start,end,scale,endZoom=1){
  const n=128;
  const distances=[0];
  function cost(arc,i,zoom){
    const a=along(arc,(i-1)/n),b=along(arc,i/n);
    return Math.hypot((b.x-a.x)/stride,(b.y-a.y)/steepStride)*zoom/(scale*unit);
  }
  for(let i=1;i<=n;i++){
    distances.push(distances[i-1]+Math.max(cost(start,i,1),cost(end,i,endZoom)));
  }
  const length=distances[n],steps=Math.max(1,Math.ceil(length));
  function at(beat){
    if(beat<=0)return 0;
    if(beat>=steps)return 1;
    const d=length*beat/steps;
    let lo=0,hi=n;
    while(hi-lo>1){
      const mid=(hi+lo)>>1;
      if(distances[mid]<d)lo=mid;
      else hi=mid;
    }
    return (lo+(d-distances[lo])/(distances[hi]-distances[lo]||1))/n;
  }
  const contacts=Array.from({length:steps+1},(_,i)=>at(i));
  return {steps,contacts,duration:(steps+1)*stepMs,at};
}

// First and last steps cover half a stride. On the intermediate beats the
// supporting shoe stays on the exact same curve parameter for a whole beat.
export function gaitAt(plan,progress){
  const {steps,contacts}=plan;
  const u=clamp(progress)*(steps+1);
  const i=Math.min(steps,Math.floor(u)),f=u-i;
  const d=i===0?.5*f*f:i===steps?steps-.5*(1-f)**2:u-.5;
  const amount=clamp(Math.min(u,steps+1-u));
  return {p:plan.at(d),phase:amount?(u-1)/2:0,amount,f,support:i%2,
    planted:contacts[i],from:contacts[Math.max(0,i-1)],to:contacts[Math.min(steps,i+1)]};
}

export function footPose(gait,arc,scale,zoom=1){
  const {p,f,from,to,support,planted,phase,amount}=gait;
  const center=along(arc,p);
  const fly=f*f*(3-2*f);
  const swing=mix(from,to,fly);
  const feet=[0,1].map(side=>{
    const fixed=side===support;
    const point=along(arc,fixed?planted:swing);
    const k=zoom/(unit*scale);
    const lift=fixed||f===1?0:Math.sin(Math.PI*f)**2*65;
    const shift=anchor=>anchor===0||anchor===1?0:(side===0?-31:30);
    const lane=fixed?shift(planted):mix(shift(from),shift(to),fly);
    return {x:(point.x-center.x)*k+lane,y:(point.y-center.y)*k-lift,lift};
  });
  return {phase,amount,feet};
}

export const resting=phase=>({phase,amount:0,feet:[{x:0,y:0,lift:0},{x:0,y:0,lift:0}]});
