import {updateTrapSurface,idleSurfaces} from './trap-surface.mjs';
import {curve,along,segment} from './projection.mjs';
import {pavingTransform} from './stone.mjs';
import {offset} from './prison-art.mjs';
import {followRoad} from './walker.mjs';
import {routeSteps,gaitAt,footPose} from './walker/sequence.mjs';

const ease=v=>{const u=Math.min(1,Math.max(0,v));return u*u*(3-2*u);};
const mix=(a,b,t)=>a+(b-a)*t;
export const unselectedOpacity=.26;
export const nearTileOpacity=.40;
export function roadWidth(mode,depth){
  const d=Math.max(0,Math.min(2,depth));
  return d<=1?mix(mode==='hall'?39:25,14,d):mix(14,7,d-1);
}
export const shift=({x,y,s})=>`translate(${x} ${y}) scale(${s})`;

// Match nodes by the absolute map ID. Reproject the same road between its two
// moving endpoints; never slide an unrelated page under the camera.
export function tracks(before,after){
  const dx=before.pos[after.view.origin].x-after.pos[after.view.origin].x;
  const ids=new Set([...Object.keys(before.pos),...Object.keys(after.pos)]);
  return [...ids].map(id=>{
    const a=before.pos[id],b=after.pos[id];
    return {id,from:a??{...b,x:Math.max(1440,b.x+dx),s:b.s*.7},
      to:b??{...a,x:a.x-dx-128},enter:!a,leave:!b};
  });
}
const actorScale=1.13;
export function scrollSteps(paths,before,after){
  const a=paths.find(row=>row.id===before.view.origin),b=paths.find(row=>row.id===after.view.origin);
  return routeSteps(curve('side',a.from,b.from),curve('side',a.to,b.to),actorScale);
}
export function scrollFrame(paths,before,after,t,steps=scrollSteps(paths,before,after)){
  const pan=ease((t-.19)/.81),pos={};
  const gait=gaitAt(steps,t/.84);
  for(const {id,from,to} of paths){
    pos[id]={x:mix(from.x,to.x,pan),y:mix(from.y,to.y,pan),s:mix(from.s,to.s,pan)};
  }
  const a=pos[before.view.origin],b=pos[after.view.origin];
  const arc=curve('side',a,b),p=along(arc,gait.p);
  return {pan,pos,walk:gait.p,pose:footPose(gait,arc,actorScale),actor:{x:p.x,y:p.y,s:actorScale}};
}
const edgeId=el=>el.dataset.from+'/'+el.dataset.to;
const groupBy=(root,cls,key)=>new Map(Array.from(root.querySelectorAll(cls),el=>[key(el),el]));
const placeId=el=>el.dataset.place;
export function updateRoad({paths,sign,surface,from,to},pos,depth){
  const arc=curve('side',pos[from],pos[to]),line=segment(arc);
  const d=Math.max(0,Math.min(2,depth)),far=Math.min(1,d);
  const w=roadWidth('side',d),sizes=[w+6,w+2,w,w*.19,w*.23];
  paths.forEach((path,i)=>{
    path.setAttribute('d',line);
    path.setAttribute('stroke-width',sizes[i]);
  });
  paths[3].setAttribute('stroke-dasharray',w*.24+' '+w*.53);
  if(surface)updateTrapSurface(surface,arc,mix(1,.55,far));
  if(sign){
    const point=along(arc,mix(.55,.5,far));
    sign.setAttribute('transform',shift({...point,s:mix(1,.55,far)}));
  }
}
const depthAlpha=layer=>layer===3?.56:layer===2?.87:1;
function tint(el,alpha,blur){
  el.style.opacity=alpha;
  el.style.filter=blur>.05?'blur('+blur.toFixed(1)+'px)':'none';
}
// Advance to each contact exactly once, even across a large frame jump.
// The movement clock is frozen while the trap's own clock keeps ticking.
export function travelClock(duration,stops){
  let elapsed=0,index=0,stopped=false;
  return dt=>{
    const stop=stops[index];
    if(!stopped)elapsed+=dt;
    const t=stopped?stop.at:Math.min(stop?.at??1,elapsed*.84/duration);
    if(stop&&t>=stop.at){
      elapsed=stop.at*duration/.84;
      stopped=!stop.advance(stopped?dt:0);
      if(!stopped)index++;
    }else if(index)stops[index-1].walk(dt);
    return t;
  };
}
export function scrollRoute(root,before,after,speed,blur,onEnd,{pageArt,setFocus,mountLandscape}){
  if(root.displayed!==before.view)mountLandscape(root,before);
  let departing=root.waitingTrap;
  root.waitingTrap=undefined;
  const current=root.querySelector('.world'),actor=departing?.clean??root.querySelector('.actor');
  const next=document.createElementNS('http://www.w3.org/2000/svg','g');
  next.innerHTML=pageArt(after);
  const target=next.firstElementChild;
  const start=before.view.origin,goal=after.view.origin;
  setFocus(current,before,goal,blur);
  const a=groupBy(current,'.place',placeId),b=groupBy(target,'.place',placeId);
  a.set(start,current.querySelector('.footing'));b.set(goal,target.querySelector('.footing'));
  const route=before.view.byId[goal].route;
  const paths=tracks(before,after);
  const steps=scrollSteps(paths,before,after);
  // New pieces enter beyond the right edge. Overlapping IDs always share one
  // transform; only replace the drawing if a concealed detail is being revealed.
  const nodes=paths.map(path=>{
    const {id,enter,leave}=path,old=a.get(id),fresh=b.get(id);
    const l=before.view.byId[id]?.layer??3,r=after.view.byId[id]?.layer??3;
    if(enter)current.insertBefore(fresh,current.firstChild);
    else if(!leave)old.after(fresh);
    return {...path,old,fresh,l,r,selected:route.includes(id)||id===start};
  });
  const first=groupBy(current,'.road-art',edgeId),last=groupBy(target,'.road-art',edgeId);
  const roads=[...new Set([...first.keys(),...last.keys()])].map(key=>{
    const old=first.get(key),fresh=last.get(key),el=old??fresh;
    if(!old)current.insertBefore(el,current.firstChild);
    const {from,to}=el.dataset;
    const l=+(old?.dataset.depth??2),r=+(fresh?.dataset.depth??2);
    const sign=el.querySelector('[data-road-sign]');
    const added=old&&!sign&&fresh?.querySelector('[data-road-sign]')?.cloneNode(true);
    if(added)el.append(added);
    const upcoming=old&&fresh?.querySelector('[data-trap]')?.cloneNode(true);
    if(upcoming)el.append(upcoming);
    const surface=upcoming||el.querySelector('[data-trap]');
    return {el,from,to,l,r,surface,upcoming,paths:Array.from(el.children).slice(0,5),sign:sign||added,added,
      selected:route.includes(to)&&(from===start||route.includes(from)),enter:!old,leave:!fresh};
  });
  const paving=root.querySelector('[data-paving]');
  const planes=Array.from(root.querySelectorAll('[data-scroll]'),el=>({el,d:+el.dataset.scroll,period:+el.dataset.period}));
  const classic=Array.from(root.querySelectorAll('[data-plane]'),el=>({el,d:+el.dataset.plane}));
  const stops=root.trapStops??[];
  const tileArt=a.get(goal)?.querySelector('[data-trap]');
  const chosen=roads.find(r=>r.from===start&&r.to===goal);
  const roadArt=chosen?.surface;
  let lastAmbient=-Infinity;
  let clock=performance.now(),total=0;
  const tick=travelClock(steps.duration,stops);
  let currentStop=0,previousT;
  const anchorT=stops.map(stop=>gaitAt(steps,stop.at/.84).p);
  function frame(time){
    if(root.cancelled)return;
    const dt=Math.max(0,time-clock)*(typeof speed==='function'?speed():speed);
    clock=time;
    total+=dt;
    const t=tick(departing?departing.prepare(dt):dt);
    const {pan,pos,actor:p,pose,walk}=scrollFrame(paths,before,after,t,steps);
    // The road and camera stay still during a reaction, only the actor
    // and the trap require per-frame updates.
    root.followActor?.(p);
    if(departing&&departing.walk(p,pos[start],pose,t,time,stops.length)){
      departing.dispose(stops.length?a.get(start):undefined);
      departing=undefined;
    }
    if(stops.length&&!departing){
      const next=stops.length===2&&t>=.63?1:0;
      if(next!==currentStop){stops[currentStop].dispose();currentStop=next;}
      const arc=curve('side',pos[start],pos[goal]);
      const stop=stops[next];
      const center=stop.tile?pos[goal]:along(arc,anchorT[next]);
      const surface=stop.tile?tileArt:roadArt;
      // Transfer the existing particles/strands to the rig. The road continues
      // to own the pool because its shoreline follows the full Bézier curve.
      if(!stop.tile&&surface&&surface.dataset.trap!=='pool')chosen.surface=null;
      stop.draw(actor,p,center,pose,t,total,arc,walk,surface,time);
    }
    if(time-lastAmbient>=80){
      idleSurfaces(root,time);
      lastAmbient=time;
    }
    if(t===previousT&&t<1){requestAnimationFrame(frame);return;}
    previousT=t;
    const approach=ease((t-.17)/.76),arrive=ease((t-.64)/.29);
    const depart=1-ease((t-.1)/.59),walked=1-ease((t-.65)/.35);
    paving?.setAttribute('patternTransform',pavingTransform(before.view.now+pan));
    for(const {el,d,period} of planes)el.setAttribute('transform',`translate(${offset(before.view.now,d,period)-d*pan} 0)`);
    for(const {el,d} of classic)el.setAttribute('transform',`translate(${-d*Math.sin(pan*Math.PI)} 0)`);
    actor.setAttribute('transform',shift(p));
    followRoad(actor,pose,t>=.84);
    for(const {id,old,fresh,l,r,enter,leave,selected} of nodes){
      const transform=shift(pos[id]);
      const fade=id===goal?arrive:approach;
      if(old){
        old.setAttribute('transform',transform);
        // Keep the paper opaque as the new face covers it. Only the icon fades.
        const opacity=leave?(id===start?walked:depart):1-ease((fade-.42)/.58);
        tint(old,(selected?depthAlpha(l):unselectedOpacity)*opacity,blur*(selected?Math.max(0,l-1)*.18:1)*(leave?1:1-fade));
      }
      if(fresh){
        fresh.setAttribute('transform',transform);
        tint(fresh,depthAlpha(r)*(enter?pan:fade),blur*Math.max(0,r-1)*.18);
      }
    }
    for(const road of roads){
      const {el,from,to,l,r,sign,added,selected,enter,leave}=road;
      updateRoad(road,pos,mix(l,r,pan));
      if(road.upcoming){
        road.upcoming.style.opacity=approach;
        if(sign)sign.style.opacity=1-approach;
      }
      if(sign&&(added||from===start))sign.style.opacity=added?approach:1-ease((t-.34)/.2);
      const alpha=leave?(to===goal?walked:depart):enter?pan:1;
      // A discarded approach must stay out of focus until it disappears.
      if(leave&&!selected)tint(el,alpha*unselectedOpacity,blur);
      else tint(el,alpha*mix(selected?(l?.87:1):unselectedOpacity,r?.87:1,approach),blur*mix(selected?l*.18:1,r*.18,approach));
    }
    if(t<1){requestAnimationFrame(frame);return;}
    root.waitingTrap=stops[currentStop]?.park?.(actor,pos[goal]);
    if(!root.waitingTrap)stops[currentStop]?.dispose();
    // Reassemble in depth order without replacing the background, props or actor.
    for(const [id,el] of b){
      const row=id===goal?target:target.children[3-after.view.byId[id].layer];
      row.append(el);
    }
    for(const [key,el] of last)if(!first.has(key))target.children[2-Number(el.dataset.depth)].prepend(el);
    current.replaceWith(target);
    onEnd(true);
  }
  requestAnimationFrame(frame);
}
