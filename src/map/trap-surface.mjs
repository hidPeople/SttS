import {along,curve} from './road-curve.mjs';

// The pool occupies a fixed interval of the same cubic as the paving.
// Neither its outline nor its depth profile depends on the walker's screen Y.
const half=.29;
export const poolDepth=p=>Math.max(0,Math.min(1,(half+.025-Math.abs(p-.5))/.20));
// Use the same bank width for entering and leaving a trap tile.
export const tileArc=curve('side',{x:-250,y:0},{x:250,y:0});
const tileRadius=along(tileArc,.5+half).x;
export const tileDepth=distance=>Math.max(0,Math.min(1,(tileRadius-distance)/(tileRadius-20)));
export const surfaceScale=1.13/1.25;
const point=({x,y})=>x.toFixed(2)+' '+y.toFixed(2);
// A fixed, uneven shoreline, swept along the local normal of the road.
export function poolPaths(arc){
  const banks=[[],[]],glints=[],ripples=[];
  for(let i=0;i<=32;i++){
    const u=i/32,t=.5+half*(2*u-1),p=along(arc,t),q=along(arc,t+.001);
    const dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy)||1;
    const offset=d=>point({x:p.x-dy*d/length,y:p.y+dx*d/length});
    const width=20*Math.sqrt(4*u*(1-u));
    banks[0].push(offset(-width*(1+.11*Math.sin(i*.72))));
    banks[1].unshift(offset(width*(1+.1*Math.sin(i*1.1))));
    if(i>2&&i<30){
      glints.push(offset(-width*.55));
      ripples.push(offset(width*.53));
    }
  }
  const line=points=>'M'+points.join(' L');
  return [line(banks.flat())+'Z',line(glints),line(ripples)];
}
export function waterClip(arc,foot,y,scale){
  const edge=Array.from({length:33},(_,i)=>{
    const p=along(arc,1-i/32);
    return {x:(p.x-foot.x)/foot.s,y:(p.y-foot.y)/foot.s+(432-y)/scale};
  });
  return 'M-640 -640H640V'+edge[0].y+' L'+edge.map(point).join(' L')+' H-640Z';
}
export function trapSurface(kind,arc){
  if(!kind||kind==='none')return '';
  const tile=!arc;
  const mid=tile?{x:0,y:0}:along(arc,.5);
  const group=`<g data-trap="${kind}" stroke-linecap="round" fill="none"`;
  if(kind==='pool'){
    const [bank,glints,ripples]=poolPaths(arc??tileArc);
    return group+` stroke-linejoin="round">
      <path d="${bank}" fill="#ea518f" stroke="#631736" stroke-width="6"/>
      <path d="${bank}" fill="#ff77a7" fill-opacity=".55" stroke="#ffb7d2" stroke-width="2.5"/>
      <path d="${glints}" stroke="#ffe1e0" stroke-width="2.6" stroke-dasharray="16 10 4 34 21 33"/>
      <path d="${ripples}" stroke="#ffb7ce" stroke-width="3" stroke-dasharray="5 24 13 33"/>
    </g>`;
  }
  if(kind!=='mist'&&kind!=='vine')return '';
  const start=group+` transform="translate(${point(mid)}) scale(${surfaceScale})">`;
  const parts=kind==='mist'?clouds():tendrils();
  return start+parts.back+'<g data-front="">'+parts.front+'</g></g>';
}

// The same paths and particles run before selection and during contact.
// Only the front group moves across the walker when the path is taken.
export const mistGradient='<radialGradient id="trap-mist"><stop stop-color="#ffc5e3" stop-opacity=".94"/><stop offset=".48" stop-color="#ff6daf" stop-opacity=".72"/><stop offset="1" stop-color="#e73385" stop-opacity="0"/></radialGradient>';
const {sin,cos}=Math;
function jet(t,i){
  const dir=i%2?1:-1,p=(t/1750+i%2*.5+(i>>1)*.087)%1;
  const power=.22+.78*Math.max(0,sin(t/295+dir*Math.PI*.5))**2;
  return {opacity:power*sin(p*Math.PI)*.78,
    transform:`translate(${dir*(78-p*103)+sin(8*p+i)*22*p} ${dir*13-161*p}) scale(${.36+1.1*p})`};
}
function clouds(){
  let back=[-1,1].map(dir=>`<ellipse cx="${dir*78}" cy="${dir*13}" rx="29" ry="6" fill="#521334" stroke="#ff82ad" stroke-width="2"/>`).join(''),front='';
  for(let i=0;i<24;i++){
    const p=jet(0,i);
    const cloud=`<g data-jet="${i}" opacity="${p.opacity}" transform="${p.transform}" fill="url(#trap-mist)"><ellipse rx="55" ry="35"/><ellipse cx="-25" cy="-12" rx="36" ry="31"/></g>`;
    if(i%2&&i%3)front+=cloud;else back+=cloud;
  }
  return {back,front};
}
const dx=[50,39,15,4],dy=[-60,36,0,-24];
const mix=(a,b,t)=>a+(b-a)*t;
function strand(t,i,x,v,h){
  const dir=i%2?1:-1,j=i>>1,s=t*.006+i*1.36;
  const base=dir*(44+j*21),idleY=-23-14*sin(s*.6)-j*4;
  const end=mix(base+18*sin(s),x+dx[j]*dir+sin(s*2)*4,v);
  const y=mix(idleY,-h+dy[j]+cos(s)*3,v);
  const bend=20*cos(s);
  return `M${base} 5 C${base+25*dir} -30 ${(base+end)*.5+bend} ${y-12*dir} ${end} ${y} q${-dir*(7+5*v)} ${sin(s)*8-6} ${-dir*(13+2*v)} ${-6+cos(s)*5}`;
}
function tendrils(){
  let back='',front='';
  for(let i=0;i<8;i++){
    const d=strand(0,i,0,0,0);
    const paths=`<g data-strand="${i}">
      <path d="${d}" stroke="#411231" stroke-width="15"/><path d="${d}" stroke="#ad396a" stroke-width="11"/>
      <path d="${d}" stroke="#ff94af" stroke-width="3" transform="translate(0 -3)"/>
      <path d="${d}" stroke="#ffcad0" stroke-width="2.4" stroke-dasharray="1 8" transform="translate(0 2)"/></g>`;
    if(i<2)back+=paths;else front+=paths;
  }
  return {back,front};
}
const motions=new WeakMap();
export function surfaceMotion(el){
  if(motions.has(el))return motions.get(el);
  const jets=Array.from(el.querySelectorAll('[data-jet]'),g=>[g,+g.dataset.jet]);
  const strands=Array.from(el.querySelectorAll('[data-strand]'),g=>[Array.from(g.children),+g.dataset.strand]);
  function draw(t,x=0,v=0,h=0,coils=[]){
    for(const [g,i] of jets){
      const p=jet(t,i);
      g.setAttribute('opacity',p.opacity);
      g.setAttribute('transform',p.transform);
    }
    for(const [paths,i] of strands){
      const d=strand(t,i,x,v,h);
      for(const p of paths)p.setAttribute('d',d);
      if(coils[i]){
        const dir=i%2?1:-1,j=i>>1;
        const k=Math.max(0,Math.min(1,(v-.65)/.35)),wrap=k*k*(3-2*k);
        coils[i].setAttribute('transform',`translate(${x+dir*dx[j]} ${-h+dy[j]}) scale(${wrap*dir} ${wrap})`);
      }
    }
  }
  motions.set(el,draw);
  return draw;
}
export function idleSurfaces(root,t){
  for(const surface of root.querySelectorAll('.world [data-trap]')){
    if(surface.dataset.trap!=='pool')surfaceMotion(surface)(t);
  }
}

export function updateTrapSurface(el,arc,s){
  if(el.dataset.trap==='pool'){
    const [bank,glints,ripples]=poolPaths(arc);
    [bank,bank,glints,ripples].forEach((d,i)=>el.children[i].setAttribute('d',d));
  }else el.setAttribute('transform',`translate(${point(along(arc,.5))}) scale(${s*surfaceScale})`);
}
