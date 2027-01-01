import {trapSurface,waterClip} from './trap-surface.mjs';
import {expression,scale,trapPose} from './trap-pose.mjs';

// Scope pins and face controls to this SVG so editor previews and replays
// don't share a pose. The clean walker is restored on handoff.
export function trapArt(actor,kind,location){
  const clean=actor;
  actor=clean.cloneNode(true);
  clean.replaceWith(actor);
  const joint=name=>actor.querySelector('[data-joint="'+name+'"]');
  const $=id=>actor.querySelector('#'+id);
  const set=(el,key,value)=>el.setAttribute(key,value);
  function insert(el,where,html){
    el.insertAdjacentHTML(where,html);
    return where==='beforebegin'?el.previousElementSibling:where==='afterend'?el.nextElementSibling:el.lastElementChild;
  }
  const overlay=insert(actor,'afterend','<g id="surface" transform="translate(640 430)"/>');
  const ground=insert(actor,'beforebegin','<g id="ground" transform="translate(640 430)"/>');
  const pins=Array.from(actor.querySelectorAll('[data-joint]'),el=>[el.dataset.joint,el]);
  const head=joint('head'),near=joint('nearArm'),farHand=joint('farHand'),torso=joint('torso');
  const forearm=insert(near,'beforebegin','<g><g clip-path="url(#lower)"><use href="#part5"/></g></g>');
  const face=insert(head,'beforeend',expression);
  const shadow=actor.querySelector('ellipse');
  const knees=['far','near'].map(side=>[joint(side+'Knee'),joint(side+'Shin'),joint(side+'Boot')]);
  let folded=false;
  const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a+(b-a)*t,group=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const sin=Math.sin,cos=Math.cos;
  function mist(){
    ground.innerHTML=`<defs><radialGradient id="mist"><stop stop-color="#ffc5e3" stop-opacity=".94"/><stop offset=".48" stop-color="#ff6daf" stop-opacity=".72"/><stop offset="1" stop-color="#e73385" stop-opacity="0"/></radialGradient></defs>`+
      group(2,i=>`<ellipse cx="${i?78:-78}" cy="${i?13:-12}" rx="29" ry="6" fill="#521334" stroke="#ff82ad" stroke-width="2"/>`);
    const jets=Array.from({length:24},(_,i)=>insert(i%2&&i%3?overlay:ground,'beforeend',`<g fill="url(#mist)"><ellipse rx="55" ry="35"/><ellipse cx="-25" cy="-12" rx="36" ry="31"/></g>`));
    return t=>jets.forEach((el,i)=>{
      const dir=i%2?1:-1,p=(t/1750+i%2*.5+(i>>1)*.087)%1;
      const power=.22+.78*Math.max(0,sin(t/295+dir*Math.PI*.5))**2;
      set(el,'opacity',power*sin(p*Math.PI)*.78);
      set(el,'transform',`translate(${dir*(78-p*103)+sin(8*p+i)*22*p} ${dir*13-161*p}) scale(${.36+1.1*p})`);
    });
  }
  // A wet sheen follows each moving leg. Once a bead comes loose, keep its
  // release point in map coordinates so seeking and slow motion are deterministic.
  function runoff(){
    const wet=insert(overlay,'beforeend',`<g clip-path="url(#shore)">
      <defs><clipPath id="shore"><rect x="-300" y="-120" width="800" height="120"/></clipPath></defs>
      ${group(2,()=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path stroke="#ff599a" stroke-width="10" opacity=".42"/>
        <path stroke="#ff78a7" stroke-width="4" stroke-dasharray="13 6 8 5"/>
        <path stroke="#ffe5ec" stroke-width="1.5" stroke-dasharray="5 14"/>
      </g>`)}
    </g>`);
    const streaks=Array.from(wet.querySelectorAll('g'));
    const splashes=insert(overlay,'beforeend','<g/>');
    const drops=Array.from({length:10},(_,i)=>{
      const time=4780+i*109,side=i%2,point=i%3===1?2:1;
      const el=insert(wet,'beforeend',`<g><path d="M0-6Q-5 3 0 3Q5 3 0-6" fill="#fc659b"/>
        <ellipse cx="-.8" cy="0" rx=".7" ry="1.4" fill="#fff4ec"/></g>`);
      const splash=insert(splashes,'beforeend','<ellipse ry="1.6" fill="#ff91b6"/>');
      return {time,side,point,el,splash};
    });
    return (t,frame,offset)=>{
      const active=t>=4500&&t<6550;
      for(const layer of [wet,splashes])set(layer,'display',active?'inline':'none');
      if(!active)return;
      for(const [i,el] of streaks.entries()){
        set(el,'opacity',1-smooth((t-4930-i*145)/915));
        set(el,'transform',`translate(${offset+(i?-2:2)} ${frame.y-430})`);
        const [hip,knee,ankle]=frame.legs[i];
        const d=`M${hip} Q${(hip[0]+knee[0])/2+2} ${(hip[1]+knee[1])/2} ${knee} Q${(knee[0]+ankle[0])/2-2} ${(knee[1]+ankle[1])/2} ${ankle}`;
        for(const p of el.children)set(p,'d',d);
        set(el,'stroke-dashoffset',-(t-4500)*.048);
      }
      for(const drop of drops){
        const {el,splash,side,point,time}=drop;
        if(t<time){
          drop.origin=undefined;
          set(el,'opacity',0);set(splash,'opacity',0);
          continue;
        }
        if(!drop.origin){
          // Scrubbing the standalone study can seek past the instant of release.
          // In live movement use the actual supporting leg on the curved road.
          const sample=frame.clock===undefined?trapPose('pool',time):frame;
          const [u,v]=sample.legs[side][point];
          const x=(sample===frame?offset:sample.x-640)+u+(side?-3:3),y=sample.y-430+v;
          if(y>=-2){set(el,'opacity',0);set(splash,'opacity',0);continue;}
          drop.origin={x,y,start:sample===frame?t:time,flight:Math.sqrt(-y/.00068)};
        }
        const {x,y,start,flight}=drop.origin;
        const dt=t-start,p=clamp(dt/flight),fade=clamp((dt-flight)/480);
        set(el,'opacity',p>=1?0:1);
        set(el,'transform',`translate(${x+dt*.042} ${y*(1-p*p)}) scale(1 ${.48+p})`);
        set(splash,'cx',x+flight*.042);
        set(splash,'rx',2+6*fade);
        set(splash,'opacity',p<1?0:.85*(1-fade));
      }
    };
  }
  function pool(){
    if(location==='tile')ground.innerHTML=trapSurface('pool');
    // The standalone study has no map layer. In game the road owns the water.
    if(!location)ground.innerHTML=`<defs><linearGradient id="wine" x2="0" y2="1"><stop stop-color="#ae366f"/><stop offset=".5" stop-color="#fa76a7"/><stop offset="1" stop-color="#a42c64"/></linearGradient></defs>
      <path d="M-183 3Q-193-13-125-12Q-58-26 16-16Q192-21 182 2Q153 18 86 15Q-113 25-183 3Z" fill="url(#wine)" stroke="#ffabc5" stroke-width="3"/>
      <path d="M-131-8q65-8 87-4M106-9l42 4" fill="none" stroke="#ffe1d6" stroke-width="3"/>`;
    overlay.innerHTML=(location?'':`<path d="M-180 2Q0-4 180 2Q130 21 0 18Q-135 18-180 2" fill="url(#wine)"/>`)+`
      <g stroke="#ffd3d4" stroke-width="2" fill="none">${group(5,()=>'<ellipse rx="39" ry="5"/>')}</g>`;
    const rings=overlay.querySelectorAll('ellipse');
    const drip=runoff();
    return (t,x,v,h,frame)=>{
      drip(frame.wetTime??t,frame,x);
      rings.forEach((el,i)=>{
        const p=(t/820+i/5)%1;
        set(el,'transform',`translate(${x-p*22} 2) scale(${.52+p})`);
        set(el,'opacity',v*(1-p));
      });
    };
  }
  function vines(){
    // The coils sit above the hand/ankle joints, with the roots behind the actor.
    const coils=Array.from({length:4},()=>insert(overlay,'beforeend',`<g fill="none" stroke-linecap="round">
      <path d="M-9-6Q-6 2 9 6M-10 0Q-1 8 8 9" stroke="#421232" stroke-width="7"/>
      <path d="M-9-6Q-6 2 9 6M-10 0Q-1 8 8 9" stroke="#d95185" stroke-width="4"/>
      <path d="M-5-3L0 0" stroke="#ffced7" stroke-width="2"/></g>`));
    const strands=Array.from({length:8},(_,i)=>{
      const holder=insert(i<2?ground:overlay,'beforeend',`<g fill="none" stroke-linecap="round">
        <path stroke="#411231" stroke-width="15"/><path stroke="#ad396a" stroke-width="11"/>
        <path stroke="#ff94af" stroke-width="3" transform="translate(0 -3)"/>
        <path stroke="#ffcad0" stroke-width="2.4" stroke-dasharray="1 8" transform="translate(0 2)"/></g>`);
      return Array.from(holder.children);
    });
    return (t,x,v,h)=>strands.forEach((paths,i)=>{
      const dir=i%2?1:-1,j=i>>1,s=t*.006+i*1.36;
      const base=dir*(44+j*21),idleY=-23-14*sin(s*.6)-j*4;
      const dx=[50,39,15,4][j],dy=[-60,36,0,-24][j];
      const end=mix(base+18*sin(s),x+dx*dir+sin(s*2)*4,v);
      const y=mix(idleY,-h+dy+cos(s)*3,v);
      const bend=20*cos(s);
      const d=`M${base} 5 C${base+25*dir} -30 ${(base+end)*.5+bend} ${y-12*dir} ${end} ${y} q${-dir*(7+5*v)} ${sin(s)*8-6} ${-dir*(13+2*v)} ${-6+cos(s)*5}`;
      for(const p of paths)set(p,'d',d);
      if(i<4){
        const wrap=smooth((v-.65)/.35);
        set(coils[i],'transform',`translate(${x+dir*dx} ${-h+dy}) scale(${wrap*dir} ${wrap})`);
      }
    });
  }
  insert(actor,'beforeend','<defs><clipPath id="waterline"><path id="depth"/></clipPath></defs>');
  const effects=({mist,pool,vine:vines})[kind]();
  function draw(t,frame,point,center,opacity=1){
    const ratio=point.s/scale;
    const offset=(point.x-center.x)/ratio;
    const transform=`translate(${center.x} ${center.y}) scale(${ratio})`;
    for(const g of [ground,overlay]){
      set(g,'transform',g===overlay&&frame.roadArc
        ?`translate(${center.x} ${point.y}) scale(${ratio})`:transform);
      set(g,'opacity',opacity);
    }
    const {y,j,front,depth,fold,bind,reaction,height,raised}=frame;
    set(actor,'transform',`translate(${point.x} ${point.y+(y-430)*ratio}) scale(${point.s})`);
    set(shadow,'cy',(430-y)/scale);
    set(shadow,'opacity',.52*(1-depth)*(1-.7*bind));
    for(const [key,el] of pins)set(el,'transform',j[key]);
    set(farHand,'display',front?'none':'inline');
    set(forearm,'display',front?'inline':'none');
    set(forearm,'transform',j.farArm+' '+j.farHand);
    if(raised&&near.nextElementSibling)torso.append(near);
    else if(!raised&&!near.nextElementSibling)torso.insertBefore(near,head);
    if(folded!==(fold>.2)){
      folded=fold>.2;
      for(const [knee,shin,boot] of knees){
        if(folded)knee.before(shin,boot);
        else knee.parentNode.append(shin,boot);
      }
    }
    set(face,'opacity',reaction>.42?1:0);
    set($('grimace'),'display',frame.grimace?'inline':'none');
    set($('breath'),'display',frame.breath?'inline':'none');
    set($('both'),'opacity',kind==='vine'||frame.breath?0:1);
    set($('lid'),'d',kind==='vine'||frame.breath?'M161 202L203 211L164 218':'M161 216Q182 200 207 212');
    set(actor,'clip-path',depth?'url(#waterline)':'none');
    if(depth)set($('depth'),'d',frame.roadArc?waterClip(frame.roadArc,point,y,scale)
      :`M-160 -300H160V${(432-y)/scale}H-160Z`);
    effects(frame.clock??t,offset,kind==='pool'?depth:bind,height,frame);
  }
  return {draw,dispose(){
    ground.remove();overlay.remove();actor.replaceWith(clean);return clean;
  }};
}
