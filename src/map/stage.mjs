import {trapSurface,mistGradient} from './trap-surface.mjs';
import {stoneDefs,slab} from './stone.mjs';
import {studyDefs,fissure,gaol,straw} from './cell-art.mjs';
import {position,curve,along,segment} from './projection.mjs';
import {defs,background,frame,model,accents} from './paper-art.mjs';
import {player,followRoad} from './walker.mjs';
import {routeSteps,gaitAt,footPose} from './walker/sequence.mjs';
import {themes,scenery,platform} from './prison-art.mjs';
import {cueDefs,drawCues} from './encounter-art.mjs';
import {scrollRoute,roadWidth,unselectedOpacity,nearTileOpacity} from './scroll-route.mjs';
const lateral=mode=>mode==='side'||!!themes[mode];

const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{const t=clamp(v);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const transform=({x,y,s=1})=>`translate(${x} ${y}) scale(${s})`;
const attr=(el,v)=>el.setAttribute('transform',v);
export function layout(mode,view,project=position){
  const pos=Object.fromEntries(view.tiles.map(t=>[t.id,project(mode,t)]));
  const roads=view.paths.map(e=>{
    const arc=curve(mode,pos[e.from],pos[e.to]);
    return {...e,arc,point:along(arc,e.layer?.5:mode==='hall'?.62:.55)};
  });
  return {pos,roads,mode,view};
}
function roadSurface(mode,line,width){
  const book=mode==='book';
  const [a,b,stitch]=themes[mode]?.road??[book?'#764334':'#24142e',book?'#cf9371':mode==='hall'?'#b7535e':'#906984',book?'#fff2c0':'#ffdbbd'];
  return `<path d="${line}" stroke="${a}" stroke-width="${width+6}" transform="translate(0 6)"/>
    <path d="${line}" stroke="${book?'#7b4132':'#e5afa3'}" stroke-width="${width+2}"/>
    <path d="${line}" stroke="${b}" stroke-width="${width}"/>
    <path d="${line}" stroke="${stitch}" stroke-width="${width*.19}" stroke-dasharray="${width*.24} ${width*.53}"/>`;
}
// Mask the composited road, so its outlines and stitching fade together.
// Incoming ends have a local origin. Full historical roads have two ends.
function roadMasks(){
  const base=unselectedOpacity/nearTileOpacity;
  return `<style>
      @keyframes route-flow {to {stroke-dashoffset:-46}}
      .road-art > .shine {opacity:0}
      .road-art.flow > .shine {opacity:1;animation:route-flow 1s linear infinite}
      .road-art.flow > path:nth-child(4) {opacity:0}
    </style>
    <radialGradient id="approach" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="200">
      <stop offset=".25" stop-color="white"/>
      <stop offset="1" stop-color="white" stop-opacity="${base}"/>
    </radialGradient>
    <mask id="incoming-road" maskUnits="userSpaceOnUse" x="-320" y="-320" width="640" height="640">
      <rect x="-320" y="-320" width="640" height="640" fill="url(#approach)"/>
    </mask>
    <linearGradient id="road-ends" gradientUnits="userSpaceOnUse" x1="0" x2="1">
      <stop offset=".1" stop-color="white"/>
      <stop offset=".42" stop-color="white" stop-opacity="${base}"/>
      <stop offset=".58" stop-color="white" stop-opacity="${base}"/>
      <stop offset=".9" stop-color="white"/>
    </linearGradient>
    <mask id="past-road" maskUnits="userSpaceOnUse" maskContentUnits="objectBoundingBox" x="0" y="0" width="1280" height="720">
      <rect x="-1" y="-12" width="3" height="25" fill="url(#road-ends)"/>
    </mask>`;
}
export function roadArt({layer,arc,road,point,from,to,history,hazard},mode){
  const width=roadWidth(mode,layer),line=segment(arc),sign=layer>0?.55:1;
  return `<g class="focusable road-art" data-from="${from}" data-to="${to}" data-depth="${layer}" data-history="${history??''}" stroke-linecap="round" fill="none"${history==='skipped'?' mask="url(#past-road)"':''}>
    ${roadSurface(mode,line,width)}
    <path class="shine" d="${line}" stroke="#fff1be" stroke-width="${width*.23}" stroke-dasharray="8 15"/>
    ${trapSurface(hazard,arc)||(road?`<g data-road-sign="" transform="translate(${point.x} ${point.y}) scale(${sign})">
      <path d="M-23 0L0-24L23 0L0 23Z" fill="#902946" stroke="#ffd995" stroke-width="3"/>
      <path d="M0-11V2M0 10V11" stroke="#ffebbf" stroke-width="5"/></g>`:'')}
    </g>`;
}
// The destination already supplies perspective scaling. Reuse the foreground
// road surface without a selectable highlight or hidden trap information.
export function feeders(tile,mode){
  return tile.feeds.map(({from,delta})=>{
    const spread=Math.sign(delta)*(108+54*(Math.abs(delta)-1));
    const start=mode==='hall'?{x:spread,y:122}:{x:-247,y:spread};
    const d=segment(curve(mode,start,{x:0,y:0}));
    return `<g data-incoming="${from}" fill="none" stroke-linecap="round" opacity="${nearTileOpacity}" mask="url(#incoming-road)" style="filter:blur(var(--route-blur))">
      ${roadSurface(mode,d,roadWidth(mode,0))}</g>`;
  }).join('');
}
function landmark(tile){
  if(tile.cellBedX)return '<g data-bed="'+tile.cellBedX+'"><use href="#cell-gaol"/>'+straw(2,tile.cellBedX)+'</g>';
  if(tile.entrance&&tile.type==='gate')return '<use href="#rift-'+tile.entrance+'"/>';
  return '';
}
export function cutout(tile,pos,mode){
  const {id,type,layer}=tile, color=accents[type];
  const obstacle=trapSurface(tile.hazard);
  const prop=landmark(tile);
  return `<g transform="${transform(pos)}" class="focusable place" data-place="${id}" data-depth="${layer}" data-history="${tile.history??''}">
    ${feeders(tile,mode)}
    <g class="shine"><ellipse cy="-48" rx="155" ry="132" fill="url(#light)" opacity=".7"/>
      ${[-1,1].map(d=>`<use class="spark" href="#art-spark" color="#fff1b9" transform="translate(${76*d} -86) scale(1.25)"/>`).join('')}</g>
    <g class="stand">${prop||obstacle||tile.cues.length?'<use href="#piece-floor"/>'+(prop||obstacle||drawCues(tile.cues)):'<use href="#piece-'+type+'"/>'}</g>
    ${tile.side && type!=='gate'?'<use href="#'+(tile.entrance?'rift-'+tile.entrance:'piece-gate')+'" transform="translate(87 -5) scale(.47)"/>':''}
    ${layer===1?`<path d="M-10 -144L0-136L10-144" fill="none" stroke="${mode==='book'?'#87354a':color}" stroke-width="5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="0 -2;0 5;0 -2" dur="1.8s" repeatCount="indefinite"/></path>`:''}
  </g>`;
}
export function rowArt({mode,pos,roads,view},layer,past=false){
  return `<g>
    ${roads.filter(e=>e.layer===layer&&!!e.history===past).map(e=>roadArt(e,mode)).join('')}
    ${view.tiles.filter(t=>t.layer===layer+1&&!!t.history===past).map(t=>cutout(t,pos[t.id],mode)).join('')}
  </g>`;
}
function pageArt(plan){
  const {mode,pos,roads,view}=plan;
  const origin=pos[view.origin];
  const prop=landmark(view.byId[view.origin]);
  return `<g class="world">
    ${[2,1,0].map(layer=>rowArt(plan,layer)).join('')}
    <g class="footing" transform="${transform(origin)}">
      ${feeders(view.byId[view.origin],mode)}
      ${lateral(mode)?'<use href="#piece-floor"/>':'<ellipse cy="5" rx="94" ry="20" fill="#492540" stroke="#ffc5a0" stroke-width="4"/>'}
      ${prop||'<ellipse cy="0" rx="74" ry="13" fill="#673854" stroke="#ffb9b9" stroke-width="2" stroke-dasharray="6 3"/>'}
    </g>
    </g>`;
}
const actorScale=mode=>mode==='hall'?.78:lateral(mode)?1.13:.93;
export function landscape(plan){
  const {mode,pos,view}=plan;
  const style=lateral(mode)?'side':mode;
  const stone=themes[mode]?.stone;
  const rock=!!stone?.floor;
  const classes=[stone?.road?'stone-road road-'+stone.road:'',rock?'stone-floor':''].filter(Boolean);
  const art=themes[mode]?scenery(themes[mode],view.side,view.now,view.stains):null;
  const floor=art?'<use href="#floor-art"/>':'';
  const pieces=Object.keys(accents).map(k=>`<g id="piece-${k}">${model(k,style,false,floor,rock)}</g>`).join('');
  const textures=stone&&(stone.road||stone.floor||stone.depth)?stoneDefs(stone,view.now):'';
  const base=rock?slab(stone.floor):art?platform(themes[mode]):'';
  // Include every prop for arriving tiles that were outside the previous view.
  const sceneryDefs=view.landmarks?studyDefs+'<defs><g id="cell-gaol">'+gaol(2)+'</g>'+
    ['pink','timber','water'].map((key,i)=>'<g id="rift-'+key+'">'+fissure(i)+'</g>').join('')+'</defs>':'';
  const stains=view.stains?'<g opacity=".52">'+[[57,223,1.1],[276,318,.73],[498,189,1.32],[747,268,.71],[933,144,1.14],[1139,406,1.5],[450,541,.93],[814,480,1.24]]
    .map(([x,y,s],i)=>'<use href="#cue-'+(i%3?'rose':'fizz')+'" transform="translate('+x+' '+y+') scale('+s+' '+s*1.6+')"/>').join('')+'</g>':'';
  return defs()+textures+sceneryDefs+`<defs>${mistGradient}${roadMasks()}<g id="floor-art">${base}</g>
    ${pieces}${cueDefs()}<g id="piece-floor">${model('battle',style,true,floor,rock)}</g></defs>
    <g class="scenery">${art?.back??background(mode,view.side)}${stains}</g>
    <g class="pathways${classes.length?' '+classes.join(' '):''}">${pageArt(plan)}</g>
    <g class="actor" transform="${transform({...pos[view.origin],s:actorScale(mode)})}">${player()}</g>
    <g class="frame">${art?.front??frame(mode)}</g>
    <g class="turn"></g>`;
}
// Replays and side trips can also rebuild the SVG. Bind the host's assets
// each time so saves, the editor and standalone previews keep the same art.
export function mountLandscape(root,plan){
  root.waitingTrap=undefined;
  root.innerHTML=landscape(plan);
  const {walker,atlas}=root.mapImages??{};
  if(walker)root.querySelector('#walker-sheet').setAttribute('href',walker);
  root.querySelector('#cave-sheet')?.setAttribute('href',atlas??'../../assets/image/map/studies/cave.png');
}
export function setFocus(root,plan,id,amount,travel=0){
  const tile=id?plan.view.byId[id]:null;
  for(const group of root.querySelectorAll('.focusable')){
    const {depth,place,from,to,history}=group.dataset;
    const d=Math.max(0,+depth-(place?1:0)-travel);
    const hidden=d>=3||group.style.display==='none';
    const near=!history&&(place?+depth===1:+depth===0);
    const keep=history?history==='taken':!tile || (place?tile.route.includes(place):tile.route.includes(to)&&(near||tile.route.includes(from)));
    // Only the next step flows by default. Hover extends the trail along
    // reachable edges, never along an incoming branch at a merge.
    if(!place)group.classList.toggle('flow',!hidden && plan.view.phase==='move' && !history && keep && (near||!!tile));
    if(hidden)continue;
    const blur=keep?amount*d*.18:amount;
    const alpha=1-.13*clamp(d)-(place?.31:0)*clamp(d-1);
    group.classList.toggle('lit',!!tile && keep && near);
    const dim=history==='skipped'&&!place?nearTileOpacity:unselectedOpacity;
    group.style.opacity=(keep?alpha:dim)*clamp(3-d);
    group.style.filter=blur?'blur('+blur+'px)':'none';
  }
}
const zoomGain=mode=>lateral(mode)?.09:mode==='hall'?.77:.18;
export function stageSteps(mode,origin,dest){
  const arc=curve(mode,origin,dest);
  return routeSteps(arc,arc,actorScale(mode),1+zoomGain(mode));
}
export function walkFrame(mode,origin,dest,progress,steps=stageSteps(mode,origin,dest)){
  const gait=gaitAt(steps,progress/.72),pan=ease((progress-.14)/.66);
  const ground=along(curve(mode,origin,dest),gait.p);
  const zoom=1+pan*zoomGain(mode);
  const x=origin.x+(ground.x-origin.x-pan*(dest.x-origin.x))*zoom;
  const y=origin.y+(ground.y-origin.y-pan*(dest.y-origin.y))*zoom;
  return {pan,zoom,x,y,walk:gait.p,
    tx:origin.x-zoom*lerp(origin.x,dest.x,pan),ty:origin.y-zoom*lerp(origin.y,dest.y,pan)};
}
function fold(root,t){
  const x=1280-1350*t,w=270*Math.sin(Math.PI*t);
  root.innerHTML=`<path d="M${x} 0L${x-w} 720H${x+w}L${x+w*1.4} 0Z" fill="url(#parchment)" stroke="#b68a61" stroke-width="2"/>
    <path d="M${x} 0L${x-w} 720L${x} 720L${x+w*1.4} 0Z" fill="url(#crease)"/>`;
}
// Replay consumes immutable before/after views and never applies a second move.
export function transition(root,oldPlan,nextPlan,id,speed,blur,onEnd){
  const mode=oldPlan.mode;
  if(lateral(mode)&&oldPlan.view.options.some(t=>t.id===id)){
    scrollRoute(root,oldPlan,nextPlan,speed,blur,onEnd,{pageArt,setFocus,mountLandscape});
    return;
  }
  mountLandscape(root,oldPlan);
  const {pos,view}=oldPlan;
  const travel=!!view.byId[id];
  const actor=root.querySelector('.actor'),world=root.querySelector('.world');
  const turn=root.querySelector('.turn'), curtains=root.parentNode.querySelector('#curtain');
  const next=document.createElementNS('http://www.w3.org/2000/svg','g');
  next.innerHTML=pageArt(nextPlan);
  root.querySelector('.pathways').append(next); next.style.opacity=0;
  const planes=[...root.querySelectorAll('[data-plane]')].map(el=>[el,Number(el.dataset.plane),el.getAttribute('transform')||'']);
  const origin=pos[view.origin],target=pos[id]||origin;
  if(travel)setFocus(world,oldPlan,id,blur);
  const goal=travel?world.querySelector('[data-place="'+id+'"]'):null;
  const steps=travel?stageSteps(mode,origin,target):null;
  const start=performance.now(),duration=(travel?steps.duration/.72:930)/speed;
  const book=mode==='book'&&travel;
  if(book)turn.innerHTML='<clipPath id="fold-in"><rect width="1360" height="720"/></clipPath>';
  const clip=turn.firstElementChild?.firstElementChild;
  if(book){
    root.querySelector('defs').append(turn.firstElementChild);
    next.setAttribute('clip-path','url(#fold-in)');
  }
  function frame(time){
    const t=clamp((time-start)/duration);
    if(t>=1){
      curtains.style.opacity=0;
      onEnd();return;
    }
    if(!travel){
      curtains.style.opacity=ease(Math.sin(Math.PI*t));
      if(t>=.5 && root.contains(actor)) mountLandscape(root,nextPlan);
    }else{
      const {tx,ty,zoom,x,y,pan}=walkFrame(mode,origin,target,t,steps);
      const reveal=ease((t-.51)/.46);
      const motion=Math.sin(Math.PI*pan);
      attr(actor,`translate(${x} ${y}) scale(${actorScale(mode)})`);
      followRoad(actor,footPose(gaitAt(steps,t/.72),curve(mode,origin,target),actorScale(mode),zoom),t>=.72);
      attr(world,`translate(${tx} ${ty}) scale(${zoom})`);
      for(const [el,d,base] of planes){
        const shifted=mode==='hall'?`translate(640 260) scale(${1+d*.002*motion}) translate(-640 -260)`:
          `translate(${-d*motion} ${(target.y-origin.y)*-.002*d*motion})`;
        attr(el,shifted+' '+base);
      }
      next.style.opacity=book?1:reveal;
      world.style.opacity=1-ease((t-.49)/.32);
      if(book){
        clip.setAttribute('x',1280-1350*reveal);
        if(reveal>0)fold(turn,reveal);
      }
      const k=1-reveal;
      if(mode==='hall')attr(next,`translate(640 220) scale(${1-k*.52}) translate(-640 -220)`);
      else if(!book)attr(next,`translate(${480*k} 0)`);
      goal.style.opacity=1-ease((t-.35)/.31);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
