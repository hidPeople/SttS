import {along,curve} from './road-curve.mjs';

// The pool occupies a fixed interval of the same cubic as the paving.
// Neither its outline nor its depth profile depends on the walker's screen Y.
const half=.29;
export const poolDepth=p=>Math.max(0,Math.min(1,(half+.025-Math.abs(p-.5))/.20));
export const tileArc=curve('side',{x:-124,y:0},{x:124,y:0});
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
  const start=group+` transform="translate(${point(mid)}) scale(${tile?.82:1})">`;
  if(kind==='mist'){
    return start+[-1,1].map(dir=>`<g transform="translate(${dir*40} ${dir*9})">
      <ellipse rx="18" ry="5" fill="#521334" stroke="#ff82ad" stroke-width="2"/>
      ${[0,1,2,3].map(i=>`<g opacity="0">
        <animateTransform attributeName="transform" type="translate" values="0 0;${-dir*29} -42;${-dir*47} -91" dur="2s" begin="${-i*.5-(dir>0?.23:0)}s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0;.65;.4;0" dur="2s" begin="${-i*.5-(dir>0?.23:0)}s" repeatCount="indefinite"/>
        <ellipse rx="26" ry="18" fill="#ff78ac"/><ellipse cx="15" cy="-6" rx="17" ry="12" fill="#ffb4d3"/></g>`).join('')}
    </g>`).join('')+'</g>';
  }
  if(kind==='vine'){
    return start+[-52,37,-9,56,-35,16].map((x,i)=>`<g transform="translate(${x} ${i-2}) scale(${i%2?1:-1} ${.65+i*.09})">
      <g><animateTransform attributeName="transform" type="rotate" values="-12;14;-12" dur="${1.3+i*.12}s" begin="${-.43*i}s" repeatCount="indefinite"/>
      <path d="M0 0C-30-36 24-26 5-49" stroke="#411231" stroke-width="15"/>
      <path d="M0 0C-30-36 24-26 5-49" stroke="#ad396a" stroke-width="11"/>
      <path d="M-6-6C-21-31 22-26 6-48" stroke="#ff94af" stroke-width="3"/></g></g>`).join('')+'</g>';
  }
  return '';
}

export function updateTrapSurface(el,arc,s){
  if(el.dataset.trap==='pool'){
    const [bank,glints,ripples]=poolPaths(arc);
    [bank,bank,glints,ripples].forEach((d,i)=>el.children[i].setAttribute('d',d));
  }else el.setAttribute('transform',`translate(${point(along(arc,.5))}) scale(${s})`);
}
