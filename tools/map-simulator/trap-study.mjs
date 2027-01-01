import {layout,mountLandscape} from '../../src/map/stage.mjs';
import {curve,along} from '../../src/map/road-curve.mjs';
import {walkPlayer} from '../../src/map/walker.mjs';
import {routeSteps,gaitAt,footPose,resting,unit} from '../../src/map/walker/sequence.mjs';
import {pose} from '../../src/map/walker/rig.mjs';

const traps={
  mist:['発情','左右の石の隙間から交互に霧が吹き出します。頭を抱え、腕を身体に寄せたまま先へ進みます。','甘い匂いに気づいて、慌てて息を止めた。\nもう遅い。歩くたび、身体の奥にこもった熱が増していく。'],
  pool:['媚薬状態 3T','足を取られ、腰まで沈みます。歩くたびに水面が揺れ、岸に近づくと元の高さに戻ります。','浅い水たまりだと思って踏み込んだ途端、腰まで沈み込んだ。\n這い上がっても、肌に絡んだ甘い雫が拭いきれない。'],
  vine:['快感値 +6','足元でうねる触手が四肢を捕らえます。もがく間は歩行を止め、解放後に歩き出します。','石畳の隙間から伸びた触手が、手足に巻きついた。\nようやく振りほどいたのに、まだ肌の上を何かが這う気がする。']
};
const $=id=>document.getElementById(id),root=$('stage');
const a={id:'a',x:300,y:430,s:1,layer:0,feeds:[],cues:[]},b={...a,id:'b',x:980,type:'rest',layer:1};
mountLandscape(root,layout('cave',{tiles:[a,b],paths:[{from:'a',to:'b',layer:0}],byId:{a,b},origin:'a',now:1},(_,t)=>t));
const actor=root.querySelector('.actor'),joint=name=>actor.querySelector('[data-joint="'+name+'"]');
const set=(el,key,value)=>el.setAttribute(key,value);
function insert(el,where,html){
  el.insertAdjacentHTML(where,html);
  return where==='beforebegin'?el.previousElementSibling:where==='afterend'?el.nextElementSibling:el.lastElementChild;
}
const overlay=insert(actor,'afterend','<g id="surface" transform="translate(640 430)"/>');
const ground=insert(actor,'beforebegin','<g id="ground" transform="translate(640 430)"/>');
const head=joint('head'),far=joint('farArm'),torso=joint('torso');
const face=insert(head,'beforeend',`<g transform="scale(1.82) translate(-178 -268)">
  <defs><radialGradient id="rouge"><stop stop-color="#fa3659" stop-opacity=".93"/><stop offset="1" stop-color="#ff6786" stop-opacity="0"/></radialGradient></defs>
  <path fill="#ffcfb4" d="M155 195Q175 182 197 188L217 201L215 228Q192 234 164 225Z"/>
  <g id="both"><path fill="#ffcfb4" d="M239 197L268 192L272 217L258 228L237 225Z"/>
    <path d="M241 211Q256 203 270 216M237 197L261 189" stroke="#461831" fill="none" stroke-width="5" stroke-linecap="round"/></g>
  <path id="lid" d="M161 216Q182 200 207 212" stroke="#391731" fill="none" stroke-linecap="round" stroke-width="6"/>
  <path d="M178 192L205 198M163 213L155 209" stroke="#60203b" fill="none" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="184" cy="230" rx="26" ry="14" fill="url(#rouge)"/><ellipse cx="256" cy="228" rx="16" ry="10" fill="url(#rouge)"/>
  <path d="M175 233l4-7m5 8 4-7m5 6 4-6" stroke="#cd3d62" stroke-width="1.8"/>
  <path d="M163 192q-15 18-3 18t3-18" fill="#d1f8ff" stroke="#643953" stroke-width="2"/>
</g>`);
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,t)=>a+(b-a)*t,group=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const k=1.25,px=k*unit;
const arc1=curve('side',a,{x:640,y:430}),arc2=curve('side',{x:640,y:430},b);
const steps=[arc1,arc2].map(arc=>routeSteps(arc,arc,k));
const sin=Math.sin,cos=Math.cos;
let kind,time=0,paused=false,close=false,last=performance.now(),effects;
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
function pool(){
  ground.innerHTML=`<defs><linearGradient id="wine" x2="0" y2="1"><stop stop-color="#ae366f"/><stop offset=".5" stop-color="#fa76a7"/><stop offset="1" stop-color="#a42c64"/></linearGradient></defs>
    <path d="M-183 3Q-193-13-125-12Q-58-26 16-16Q192-21 182 2Q153 18 86 15Q-113 25-183 3Z" fill="url(#wine)" stroke="#ffabc5" stroke-width="3"/>
    <path d="M-131-8q65-8 87-4M106-9l42 4" fill="none" stroke="#ffe1d6" stroke-width="3"/>`;
  overlay.innerHTML=`<path d="M-180 2Q0-4 180 2Q130 21 0 18Q-135 18-180 2" fill="url(#wine)"/>
    <g stroke="#ffd3d4" stroke-width="2" fill="none">${group(5,()=>'<ellipse rx="39" ry="5"/>')}</g>`;
  const rings=overlay.querySelectorAll('ellipse');
  return (t,x,v)=>{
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
function grip(side,x,y,v){
  const farSide=side==='far',sx=farSide?59:-73,sy=farSide?-246:-248;
  const dx=x-sx,dy=y-sy,r=Math.min(355,Math.max(26,Math.hypot(dx,dy)));
  const shoulder=-Math.atan2(dx,dy)+(farSide?-1:1)*Math.acos((r*r+191**2-166**2)/(2*r*191));
  const elbow=-Math.atan2(dx+191*sin(shoulder),dy-191*cos(shoulder))-shoulder;
  // Interpolate across the short arc so hands never spin when the target passes overhead.
  const rotate=(el,a)=>{
    const m=el.getAttribute('transform'),start=Number(m.match(/rotate\(([^)]+)\)/)[1]);
    const diff=Math.atan2(sin(a-start*Math.PI/180),cos(a-start*Math.PI/180));
    set(el,'transform',m.replace(/rotate\([^)]+\)/,'rotate('+(start+diff*180/Math.PI*v)+')'));
  };
  rotate(joint(side+'Arm'),shoulder);
  rotate(joint(side+'Hand'),elbow);
}
function draw(t){
  const poolMode=kind==='pool',fog=kind==='mist';
  const first=t<3160,arc=first?arc1:arc2,i=first?0:1;
  const u=first?clamp((t-350)/1760):clamp((t-4080)/1760);
  const gait=gaitAt(steps[i],u);
  const state=u>0&&u<1?footPose(gait,arc,k):resting(t/2400);
  const x=along(arc,gait.p).x;
  const v=poolMode?smooth((175-Math.abs(x-640))/109):
    smooth((t-1760)/410)*(fog?1:1-smooth((t-3530)/410));
  const spread=kind==='vine'?v:0;
  if(spread)state.feet.forEach((foot,i)=>{foot.x=mix(foot.x,i?-209:209,spread);foot.y-=spread*12;});
  const h=pose(state).height*px;
  const lift=spread*(63+2*sin(t*.044));
  const y=430+(poolMode?(h+1.4*sin(t*.012))*v:0)-lift;
  set(actor,'transform',`translate(${x} ${y}) scale(${k})`);
  set(actor.querySelector('ellipse'),'opacity',.52*(1-v));
  walkPlayer(actor,state);
  set(face,'opacity',v);
  set($('both'),'opacity',kind==='vine'?0:1);
  set($('lid'),'d',kind==='vine'?'M161 202L203 211L164 218':'M161 216Q182 200 207 212');
  if(fog&&v){
    if(far.parentNode!==torso)torso.insertBefore(far,head);
    const down=smooth((t-2740)/660);
    grip('near',mix(-167,41,down),mix(-451,-175,down),v);
    grip('far',mix(181,32,down),mix(-456,21,down),v);
  }else{
    if(far.parentNode===torso)joint('back').append(far);
    if(spread){
      grip('near',-355,-425,v);grip('far',337,-425,v);
    }
    if(poolMode&&v){
      grip('near',-281,-209,v*.77);grip('far',289,-118,v*.77);
    }
  }
  if(v)set(head,'transform',head.getAttribute('transform')+' rotate('+v*((fog?-9:8)+3*sin(t*.027))+')');
  // Clip only behind the surface, not the shore or the other two traps.
  set(actor,'clip-path',poolMode&&v?'url(#waterline)':'none');
  set($('depth'),'height',300+(432-y)/k);
  effects(t,x-640,v,h+lift);
  set(root,'viewBox',close?`${x-234} ${y-210} 468 263.25`:'0 0 1280 720');
  $('caption').hidden=t<5750;
  $('time').value=t;
  $('clock').value=(t/1000).toFixed(2)+' s';
}
insert(ground,'beforebegin','<defs><clipPath id="waterline"><rect id="depth" x="-160" y="-300" width="320" height="300"/></clipPath></defs>');
function select(id){
  kind=id;
  for(const el of document.querySelectorAll('[data-id]'))set(el,'aria-pressed',el.dataset.id===id);
  const [effect,note,line]=traps[id];
  $('info').textContent=note;
  $('badge').textContent=effect;
  $('caption').textContent=line;
  ground.replaceChildren();overlay.replaceChildren();
  effects=({mist,pool,vine:vines})[id]();
  play(0);
}
function play(t){
  paused=false;time=t;$('pause').textContent='一時停止';draw(t);
}
for(const el of document.querySelectorAll('[data-id]'))el.onclick=()=>select(el.dataset.id);
$('again').onclick=()=>play(0);
$('hit').onclick=()=>play(1350);
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'再生':'一時停止';};
$('time').oninput=e=>{paused=true;$('pause').textContent='再生';draw(time=Number(e.target.value));};
$('zoom').onclick=()=>{close=!close;set($('zoom'),'aria-pressed',close);$('zoom').textContent=close?'全体表示':'キャラを拡大';draw(time);};
select('mist');
requestAnimationFrame(function frame(now){
  if(!paused)draw(time=(time+Math.min(70,now-last)*Number($('speed').value))%7400);
  last=now;requestAnimationFrame(frame);
});
