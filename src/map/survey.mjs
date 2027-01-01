import {position} from './projection.mjs';
import {layout,rowArt,setFocus} from './stage.mjs';
import {shift,updateRoad,nearTileOpacity} from './scroll-route.mjs';
import {pavingTransform} from './stone.mjs';
import {offset} from './prison-art.mjs';

const pitch=418;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;

// Sample the normal stage at each depth. The first three rows are the same
// objects used for movement. Extend at both ends in the same coordinate space.
export function surveyPlan(mode,view){
  const last=view.tiles.at(-1).layer;
  const origin=position(mode,view.byId[view.origin]);
  const entry=position(mode,{...view.byId[view.origin],layer:1});
  const tracks=view.tiles.map(tile=>{
    const {id,layer,total}=tile;
    const points=[1,2,3].map(l=>position(mode,{...tile,layer:l}));
    const near=points[0],far=points[2];
    // A distant row can contain more than three branches from multiple parents.
    near.s*=Math.min(1,2.15/Math.max(1,total-1));
    // Bring the whole current row back into its lanes together so a skipped
    // neighbour never passes through the player while fading in.
    points.unshift(id===view.origin?origin:layer===0?
      {...near,x:origin.x+near.x-entry.x,y:origin.y+near.y-entry.y}:
      {...near,x:near.x-pitch});
    points.push({...far,x:far.x+235,y:far.y-24,s:far.s*.72});
    return {id,layer,points};
  });
  const first=Math.min(0,view.tiles[0].layer);
  return {mode,view,last,min:first*pitch,max:Math.max(0,last-1)*pitch,tracks};
}
export function cameraFrame(plan,pixels){
  const travel=Math.max(plan.min,Math.min(plan.max,pixels))/pitch,pos={};
  for(const {id,layer,points} of plan.tracks){
    const d=layer-travel;
    if(d<=0){
      pos[id]={...points[0],x:points[0].x+pitch*d};
    }else if(d>=4){
      pos[id]=points[4];
    }else{
      const i=Math.floor(d),t=d-i,a=points[i],b=points[i+1];
      pos[id]={x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),s:mix(a.s,b.s,t)};
    }
  }
  return {pos,travel};
}
export function extraRows(plan,past=false){
  const {pos}=cameraFrame(plan,0);
  const art=layout(plan.mode,plan.view,(_,tile)=>pos[tile.id]);
  let html='';
  if(past){
    for(let layer=0;layer>=plan.min/pitch-1;layer--)html+=rowArt(art,layer,true);
  }else{
    for(let layer=plan.last-1;layer>=3;layer--)html+=rowArt(art,layer);
  }
  return html;
}

// No run mutations during panning. Targets stay attached to their original
// nodes; camera depth never changes which exits can actually be selected.
export function setupSurvey(getView,getMode,canOpen,getFocus,host){
  const $=host?.get??(id=>document.getElementById(id));
  const scene=$('scene'),svg=$('picture'),range=$('surveyRange'),spots=$('spots');
  let camera=null,drag=null,animation=0,frame=0,dragged=false;
  function focus(){
    if(!camera)return false;
    const {plan,world,labels,travel}=camera;
    const id=getFocus(),tile=plan.view.byId[id];
    setFocus(world,plan,id,+$('defocus').value,travel);
    for(const {el,t} of labels){
      const d=t.layer-travel;
      el.classList.toggle('hot',t.id===id);
      const dim=t.history==='skipped'||(!t.history&&tile&&!tile.route.includes(t.id));
      const fade=t.layer===1?clamp(2-d):clamp(3-d);
      el.style.opacity=(dim?.44:1)*fade*(t.history?clamp(-travel*2):1);
      if(t.layer===1)el.style.pointerEvents=fade<.1?'none':'';
    }
    return true;
  }
  function pan(pixels){
    const {plan,planes,places,roads,actor,foot,labels,past,spurs}=camera;
    const {pos,travel}=cameraFrame(plan,pixels);
    camera.travel=travel;
    range.value=travel*pitch;
    camera.paving?.setAttribute('patternTransform',pavingTransform(plan.view.now+travel));
    for(const {el,d,classic,period} of planes){
      const x=classic?-d*travel/(1+Math.abs(travel)):offset(plan.view.now+travel,d,period);
      el.setAttribute('transform',`translate(${x} 0)`);
    }
    const base=pos[plan.view.origin];
    const reveal=clamp(-travel*2);
    past.style.opacity=reveal;
    for(const spur of spurs)spur.style.opacity=nearTileOpacity*(1-reveal);
    foot.style.opacity=actor.style.opacity=clamp(4+travel);
    foot.setAttribute('transform',shift(base));
    if(svg.waitingTrap)svg.waitingTrap.idle(base,clamp(4+travel));
    else actor.setAttribute('transform',shift({...base,s:1.13*base.s}));
    for(const {el,id,layer} of places){
      const visible=layer-travel<4&&pos[id].x>-240;
      el.style.display=visible?'':'none';
      if(visible)el.setAttribute('transform',shift(pos[id]));
    }
    for(const road of roads){
      const d=road.layer-travel;
      const visible=d<3&&pos[road.to].x>-80;
      road.el.style.display=visible?'':'none';
      if(visible)updateRoad(road,pos,d);
    }
    for(const {el,t} of labels){
      const {x,y}=pos[t.id];
      const d=t.layer-travel;
      el.style.left=x+'px';
      el.style.top=(y+(t.layer===1?50:13))+'px';
      if(t.layer!==1)el.style.fontSize=(15+5*clamp(2-d))+'px';
    }
    focus();
  }
  function open(){
    if(camera)return true;
    if(!canOpen())return false;
    const plan=surveyPlan(getMode(),getView());
    if(!plan.max&&!plan.min)return false;
    const world=svg.querySelector('.world');
    const extra=document.createElementNS('http://www.w3.org/2000/svg','g');
    extra.innerHTML=extraRows(plan);
    world.prepend(extra);
    const past=document.createElementNS('http://www.w3.org/2000/svg','g');
    past.innerHTML=extraRows(plan,true);
    const foot=world.querySelector('.footing');
    foot.before(past);
    // Fade only the short stubs replaced by real incoming roads.
    const spurs=[...world.querySelectorAll('[data-incoming]')].filter(el=>{
      const to=el.closest('.place')?.dataset.place??plan.view.origin;
      return plan.view.paths.some(e=>e.history&&e.from===el.dataset.incoming&&e.to===to);
    });
    const planes=Array.from(svg.querySelectorAll('[data-scroll],[data-plane]'),el=>({
      el,period:+el.dataset.period,d:+(el.dataset.scroll??el.dataset.plane),classic:el.hasAttribute('data-plane')
    }));
    const places=Array.from(world.querySelectorAll('.place'),el=>({el,id:el.dataset.place,layer:+el.dataset.depth}));
    const roads=Array.from(world.querySelectorAll('.road-art'),el=>({
      el,from:el.dataset.from,to:el.dataset.to,layer:+el.dataset.depth,
      paths:Array.from(el.children).slice(0,5),sign:el.querySelector('[data-road-sign]'),surface:el.querySelector('[data-trap]')
    }));
    for(const t of plan.view.tiles){
      if(t.layer<3&&!t.history)continue;
      const el=document.createElement('span');
      el.className='distant';
      el.dataset.id=t.id;
      el.textContent=t.name;
      spots.append(el);
    }
    const labels=Array.from(spots.children,el=>({el,t:plan.view.byId[el.dataset.id]}));
    camera={plan,paving:svg.querySelector('[data-paving]'),world,extra,past,spurs,planes,places,roads,labels,travel:0,
      actor:svg.querySelector('.actor'),foot};
    scene.classList.add('scouting');
    range.min=plan.min;range.max=plan.max;
    $('surveyDepth').textContent='深度 '+(plan.view.now+plan.min/pitch)+' ～ '+(plan.view.now+plan.last);
    $('survey').textContent='現在地に戻る';
    pan(0);
    return true;
  }
  function stop(){
    cancelAnimationFrame(animation);
    cancelAnimationFrame(frame);
    frame=animation=0;
  }
  function release(){
    if(drag&&scene.hasPointerCapture(drag.id))scene.releasePointerCapture(drag.id);
    drag=null;
    scene.classList.remove('dragging');
  }
  function close(){
    release();stop();
    if(!camera)return;
    pan(0);
    camera.extra.remove();
    camera.past.remove();
    for(const spur of camera.spurs)spur.style.removeProperty('opacity');
    for(const {el,t} of camera.labels)if(t.layer>=3||t.history)el.remove();
    camera=null;
    scene.classList.remove('scouting');
    $('survey').textContent='マップを見渡す';
  }
  function glide(to,done){
    stop();
    const start=performance.now(),from=camera.travel*pitch;
    const duration=Math.min(420,90+Math.abs(to-from)*.29);
    function tick(time){
      const t=clamp((time-start)/duration);
      pan(mix(from,to,t*t*(3-2*t)));
      if(t<1)animation=requestAnimationFrame(tick);
      else{
        animation=0;
        if(!to)close();
        done?.();
      }
    }
    if(from===to)tick(start+duration);
    else animation=requestAnimationFrame(tick);
  }
  function home(done){
    release();
    if(camera)glide(0,done);
  }
  if(host)return {close,focus,pan(pixels){if(open())pan(pixels);},get offset(){return camera?camera.travel*pitch:0;},get active(){return !!camera;}};
  range.oninput=()=>{stop();pan(+range.value);};
  range.onchange=()=>{if(camera&&!+range.value)close();};
  $('exitSurvey').onclick=()=>home();
  $('survey').onclick=()=>{
    if(camera)home();
    else if(open())glide(camera.plan.max?Math.min(camera.plan.max,2*pitch):Math.max(camera.plan.min,-2*pitch));
  };
  scene.addEventListener('pointerdown',e=>{
    if(e.isPrimary)dragged=false;
    if(!canOpen()||!e.isPrimary||e.button!==0||e.target.closest('#surveyBar,#battleHud,#decision'))return;
    stop();
    drag={id:e.pointerId,x:e.clientX,origin:camera?camera.travel*pitch:0,scale:1280/scene.getBoundingClientRect().width};
  });
  window.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.held){
      if(Math.abs(e.clientX-drag.x)<7)return;
      dragged=true;
      drag.held=true;
      scene.setPointerCapture(e.pointerId);
      scene.classList.add('dragging');
      if(!open())return;
    }
    if(!camera)return;
    drag.pixels=drag.origin+(drag.x-e.clientX)*drag.scale;
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;pan(drag.pixels);});
  });
  // A drag that starts and ends over the same exit must not take that exit.
  spots.addEventListener('click',e=>{
    if(dragged&&e.detail>0)e.stopPropagation();
  },true);
  function end(e){
    if(!drag||(e.pointerId!=null&&drag.id!==e.pointerId))return;
    if(drag.held&&camera){
      stop();
      pan(drag.pixels??drag.origin);
      if(Math.abs(camera.travel)<.09)home();
    }
    release();
  }
  for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,end);
  return {close,home,focus,get active(){return !!camera;}};
}
