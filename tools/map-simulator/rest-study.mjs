import {hipOptions,bindHipStudy,secondStage} from './hip-study.mjs';
import {layout,mountLandscape} from '../../src/map/stage.mjs';
import {scale,expression} from '../../src/map/trap-pose.mjs';
import {bindFoldedLeg} from '../../src/map/walker/rig.mjs';
import {faceSpace,nearEye,farEye,lips,bindNormalFace} from '../../src/map/walker/face.mjs';
import {trapArt} from '../../src/map/trap-art.mjs';
import {clips,canPeak,peakAt,sample,duration,pokeDuration} from './rest-poses.mjs';

const $=id=>document.getElementById(id),svg=$('stage');
const set=(node,k,v)=>node.setAttribute(k,v);
const add=(el,html)=>{el.insertAdjacentHTML('beforeend',html);return el.lastElementChild;};
const show=(el,yes)=>set(el,'display',yes?'inline':'none');
const clamp=v=>Math.max(0,Math.min(1,v));
const num=v=>String(v).padStart(2,'0');
const speed=() => Number($('rate').value);
const spots=Object.fromEntries(clips.map(([id])=>[id,id==='vine'?
  [[0,'接近'],[1750,'拘束'],[2510,'反応'],[4230,'落下'],[4475,'着地'],[5390,'起き上がり'],[6310,'歩行']]:
  id==='idle'?[[0,'待機'],[920,'瞬き'],[2370,'口を閉じる'],[8810,'口の動き'],[10970,'二度瞬き']]:
  id==='weak'?[[0,'踏み出し'],[1000,'よろめき'],[2200,'歩行'],[3200,'膝の脱力'],[4250,'静止']]:
  id==='sleep'?[[0,'膝をつく'],[1000,'腰を下ろす'],[1660,'膝を抱く'],[2800,'寝息'],[5060,'目覚め'],[5880,'膝立ち'],[6570,'立ち上がり']]:
  id==='sit'?[[0,'膝をつく'],[1000,'腰を下ろす'],[1660,'反復'],[3480,'反り返り'],[3700,'反応'],[4870,'余韻'],[5880,'膝立ち'],[6570,'立ち上がり']]:
  id==='search'?[[0,'膝をつく'],[1100,'足元を見る'],[1690,'手を伸ばす'],[3170,'拾う'],[4300,'手元を見る'],[6070,'立ち上がり']]:
  id==='guard'?[[0,'腕を上げる'],[680,'胸元へ回す'],[1190,'肩を抱く'],[6070,'腕を下ろす']]:
  canPeak(id)?[[0,'姿勢を変える'],[1300,'反復'],[3480,'反り返り'],[3700,'反応'],[4870,'余韻'],[6070,'立ち上がり']]:
  [[0,'姿勢を変える'],[1350,'動作'],[4600,'ひと息'],[6070,'立ち上がり']]]));
let id,time=0,paused=false,close=true,last=performance.now(),paint;
const floor=430;
const gestures={
  step:[[0,'つつく'],[105,'一歩下がる'],[316,'踏みとどまる'],[710,'足を戻す'],[875,'にっこり'],[1780,'待機']],
  balance:[[0,'つつく'],[130,'片足を上げる'],[460,'おっとっと'],[1230,'足を下ろす'],[1590,'着地'],[2120,'待機']]
};
let poke=null,nextPoke='step',once=false,offset=0;
const timeline=()=>gestures[poke]??spots[id];
const endTime=()=>poke?pokeDuration[poke]+470:duration(id);
const peer=$('peer'),sides=['base','C'];
let comparing=false,detail=true,otherPaint;
function character(svg=$('stage'),side=0){
  const prefix=side?'right-':'';
  if(!side){
    const start={id:'a',type:'start',x:640,y:floor,s:1,layer:0,feeds:[],cues:[]};
    mountLandscape(svg,layout('cave',{tiles:[start],paths:[],byId:{a:start},origin:'a',now:2},(_,p)=>p));
    const ground=svg.querySelector('.footing');
    ground.lastElementChild.remove();
    if(id==='weak'||id==='vine'){
      for(const x of [-235,235,470]){
        ground.insertAdjacentHTML('afterbegin','<use href="#piece-floor" transform="translate('+x+' 0)"/>');
      }
    }
    if(comparing)secondStage(svg,peer);
  }
  const vine=id==='vine'?trapArt(svg.querySelector('.actor'),'vine'):null;
  const actor=svg.querySelector('.actor');
  const joint=name=>actor.querySelector('[data-joint="'+name+'"]');
  const joints=Array.from(actor.querySelectorAll('[data-joint]'),el=>[el.dataset.joint,el]);
  const shadow=actor.querySelector('ellipse'),head=joint('head');
  const neutral=vine?null:bindNormalFace(actor);
  const legDepth=['sleep','sit','squat','idle'].includes(id)?bindFoldedLeg(actor):null;
  // Keep the real trap expression intact when seeking between the fall,
  // the seated hold and the first step.
  const face=add(head,expression.replaceAll('id="','id="'+prefix+'study-').replaceAll('url(#rouge)','url(#'+prefix+'study-rouge)'));
  let smile,surprise;
  if(id==='idle'){
    const hit=add(actor,'<rect data-poke="" x="-42" y="-126" width="84" height="132" rx="22" fill="transparent"/>');
    hit.addEventListener('click',()=>trigger(nextPoke,true));
    const features='<path d="'+nearEye+' '+farEye+' '+lips+'" fill="#ffcfb4"/>';
    const blush='<ellipse cx="185" cy="230" rx="21" ry="10" fill="url(#study-rouge)"/><ellipse cx="256" cy="227" rx="15" ry="8" fill="url(#study-rouge)"/>';
    const start='<g transform="'+faceSpace+'" stroke-linecap="round" stroke-linejoin="round">'+features+blush;
    smile=add(head,start+'<path d="M161 213Q181 190 206 211M241 209Q256 193 268 209" fill="none" stroke="#391731" stroke-width="5.5"/>'+
      '<path d="M214 245Q225 258 238 244" fill="none" stroke="#63253a" stroke-width="3.8"/></g>');
    surprise=add(head,start+'<path d="M161 196L205 211L163 222M268 196L241 210L267 220" fill="none" stroke="#391731" stroke-width="6"/>'+
      '<path d="M214 254Q215 235 227 236Q240 237 239 254Q225 263 214 254Z" fill="#8e3153" stroke="#542039" stroke-width="3"/>'+
      '<path d="M218 254Q224 247 235 253" fill="none" stroke="#ff99a4" stroke-width="3"/></g>');
  }
  const parts=Object.fromEntries(['both','lid','grimace','breath','rouge'].map(key=>[key,face.querySelector('#'+prefix+'study-'+key)]));
  const brow=parts.lid.nextElementSibling;
  const sweat=face.querySelector('path[fill="#d1f8ff"]');
  const lip=parts.breath.querySelectorAll('path')[1],shine=parts.breath.lastElementChild;
  const teeth=add(parts.grimace,'<path d="M215 251Q222 241 238 249L237 255Q224 252 215 255Z" fill="#fff4df" stroke="#622438" stroke-width="2.7"/>');
  const near=joint('nearArm'),farHand=joint('farHand');
  let forward,between,upperWidth,wrapClip,occluder;
  if(!vine){
    near.insertAdjacentHTML('beforebegin','<g data-palm=""><g clip-path="url(#lower)"><use href="#part5"/></g></g>');
    forward=near.previousElementSibling;
    if(id==='guard'||id==='pant'){
      forward.replaceChildren(...Array.from(farHand.children,el=>el.cloneNode(true)));
      if(id==='guard'){
        // Keep the forearm behind the torso. Reveal its front copy from the
        // outside while it is clear of the body; never swap a whole limb.
        wrapClip=add(svg,'<clipPath id="wrap-reveal" clipPathUnits="userSpaceOnUse"><rect y="-500" width="720" height="840"/></clipPath>').firstElementChild;
        const wrap=document.createElementNS(svg.namespaceURI,'g');
        set(wrap,'clip-path','url(#wrap-reveal)');
        forward.before(wrap);
        wrap.append(forward);
      }else{
        // Only the lower arm crosses the far knee, still behind the near leg.
        between=document.createElementNS(svg.namespaceURI,'g');
        joint('nearThigh').parentNode.before(between);
        between.append(forward);
        // Compensate only across the limb so foreshortening keeps its thickness.
        upperWidth=document.createElementNS(svg.namespaceURI,'g');
        const upper=joint('farArm').firstElementChild;
        upper.before(upperWidth);
        upperWidth.append(upper);
      }
    }
    if(id==='sit'||id==='squat'){
      // The same moving leg covers the reaching hand, independently of the waist.
      set(joint('nearThigh').parentNode,'id',prefix+'rest-near-leg');
      const mask=add(svg,'<mask id="'+prefix+'rest-hand-depth" maskUnits="userSpaceOnUse" x="-600" y="-600" width="1200" height="1200">'+
        '<rect x="-600" y="-600" width="1200" height="1200" fill="white"/>'+
        '<use href="#'+prefix+'rest-near-leg" style="filter:brightness(0)"/></mask>');
      occluder=mask.lastElementChild;
      const sleeve=document.createElementNS(svg.namespaceURI,'g');
      set(sleeve,'mask','url(#'+prefix+'rest-hand-depth)');
      near.before(sleeve);
      sleeve.append(near);
    }
    if(['sleep','kneel','sit','search'].includes(id)){
      for(const side of ['far','near']){
        if(side==='far'&&id==='search')continue;
        joint(side+'Knee').before(joint(side+'Shin'),joint(side+'Boot'));
      }
    }
  }
  const hip=comparing?bindHipStudy(actor):null;
  const debug=add(svg,'<g data-bone=""><path d="M0 430H1280" stroke="#ffe19f" stroke-width=".8" stroke-dasharray="5 4"/></g>');
  // Read the actual transformed pins so left/right and depth can be inspected
  // even when an arm passes behind the torso.
  const skeleton=[];
  const farFront=forward??near.previousElementSibling;
  for(const side of ['near','far']){
    for(const limb of ['Arm','Leg']){
      const color=side==='near'?'#ffe68b':'#84ebf3';
      const points=limb==='Arm'?[[joint(side+'Arm'),0,0],[joint(side+'Hand'),152,177],[joint(side+'Hand'),152,283]]:
        [[joint(side+'Thigh').parentNode,0,0],[joint(side+'Knee'),0,0],[joint(side+'Boot'),139,240]];
      const line=add(debug,'<polyline fill="none" stroke="'+color+'" stroke-width="1.4"/>');
      const pins=points.map(()=>add(debug,'<circle r="2.4" fill="'+color+'" stroke="#351d30" stroke-width=".75"/>'));
      skeleton.push({points,line,pins});
    }
  }
  const sleep=add(svg,'<g fill="#ffdfa9" font-family="Georgia" font-style="italic" font-weight="bold" stroke="#371d37" stroke-width=".8" paint-order="stroke"><text>z</text><text>z</text><text>Z</text></g>');
  const beads=add(svg,'<g fill="#ffedf2" stroke="#ee9bb6" stroke-width=".5" opacity=".76"/>');
  const spray=Array.from({length:9},(_,i)=>({
    at:peakAt(id)+[40,114,203,310,508,604,710,925,1020][i],
    dot:add(beads,'<ellipse rx="'+(.78+(i%3)*.17)+'" ry="'+(1.4+i%3*.5)+'"/>'),
    ring:add(beads,'<ellipse fill="none" stroke="#ffcdd9" stroke-width=".8" ry=".85"/>')
  }));
  const trails=[0,1].map(()=>add(beads,'<path fill="none" stroke="#ffdee8" stroke-width="1.45" stroke-linecap="round"/>'));
  function liquid(f,t){
    const visible=canPeak(id)&&$('drops').checked&&$('peak').checked;
    show(beads,visible);
    if(!visible)return;
    for(const [i,item] of spray.entries()){
      const {dot,ring,at}=item,dt=t-at;
      if(dt<0||dt>1100){show(dot,false);show(ring,false);continue;}
      // Freeze the emission point at birth, not at the character's current hip.
      const b=item.origin??=sample(id,at);
      const x=b.x+(b.legs?.[0]?.[0][0]??6)-2;
      const h=Math.max(2,b.height-6);
      const life=105+Math.sqrt(h/.00084);
      const u=clamp(dt/life);
      const vx=(id==='vine'?13:6)+i%4*5;
      const y=floor-h*(1-u*u)-9*u*(1-u);
      show(dot,u<1);show(ring,u===1);
      set(dot,'transform','translate('+(x+vx*u)+' '+y+') rotate('+(-Math.atan2(vx,2*u*h-9+18*u)*180/Math.PI)+')');
      const fade=clamp((dt-life)/275);
      set(ring,'cx',x+vx);set(ring,'cy',floor);set(ring,'rx',1+fade*5);set(ring,'opacity',1-fade);
    }
    for(const [i,path] of trails.entries()){
      const u=(t-peakAt(id)-i*270)/1420;
      const visible=f.legs?.length&&u>0&&u<1;
      show(path,!!visible);
      if(!visible)continue;
      const [hip,knee,ankle]=f.legs[i];
      const point=([x,y])=>[x+f.x+(i?2:-2),floor+y];
      set(path,'d','M'+point(hip)+' Q'+point([(hip[0]+knee[0])/2+2,(hip[1]+knee[1])/2])+' '+point(knee)+' L'+point(ankle));
      set(path,'pathLength',100);set(path,'stroke-dasharray','19 120');set(path,'stroke-dashoffset',20-u*120);
      set(path,'opacity',.87*Math.sin(Math.PI*u));
    }
  }
  function expressionAt(f){
    const style=$('face').value!=='auto'&&f.peak.arch>.18?$('face').value:f.face;
    const sleepy=style==='sleep',hard=style==='clench'||style==='strain';
    if(smile){
      show(smile,style==='smile');
      show(surprise,style==='startled');
      set(face,'opacity',0);
      neutral(time+offset,true,style==='normal');
      return;
    }
    set(face,'opacity',style==='normal'?0:1);
    if(vine){
      show(vine.face,style==='landing');
      show(face,style!=='landing');
      if(style==='landing')return;
    }else neutral(time,id==='idle',style==='normal',id==='search'?f:undefined);
    show(parts.both,style!=='strain');
    show(parts.grimace,hard);show(teeth,style==='clench');
    show(parts.breath,!hard);show(shine,!sleepy);
    show(brow,!sleepy);show(sweat,!sleepy);
    set(parts.lid,'d',hard?'M159 202L203 211L163 220':sleepy?'M161 209Q183 225 207 208':'M161 216Q182 199 207 212');
    set(parts.both.lastElementChild,'d',sleepy?'M241 208Q255 218 269 207':hard?'M268 202L242 210L268 216M239 195L260 189':'M241 211Q256 203 270 216M237 197L261 189');
    set(lip,'d',sleepy?'M221 249Q226 253 231 249':style==='open'?'M215 249Q226 235 239 247Q236 264 223 260Q216 258 215 249':'M218 249Q224 241 234 246Q234 256 227 256Q221 256 218 249');
    set(parts.rouge.firstElementChild,'stop-opacity',sleepy?.2:f.peak.arch>.1?1:.73);
    set(lip,'fill',sleepy?'none':'#993254');
    show(sleep,sleepy);
    if(sleepy)Array.from(sleep.children).forEach((el,i)=>{
      const p=(time/2260+i/3)%1;
      set(el,'transform','translate('+(707+12*Math.sin(p*4))+' '+(378-42*p)+') scale('+(p*.44+.44)+')');
      set(el,'opacity',Math.sin(p*Math.PI)*f.curl);
    });
  }
  return (t,f)=>{
    if(vine){
      vine.draw(t,f,{x:f.x,y:f.y,s:scale},{x:640,y:430},1-clamp((t-6100)/1400));
    }else{
      set(actor,'transform','translate('+f.x+' '+f.y+') scale('+scale+')');
      for(const [key,node] of joints)set(node,'transform',f.j[key]);
      show(farHand,!f.front);show(forward,f.front||!!wrapClip);
      legDepth?.(f.j,!!f.legInFront,hip?hip(f,sides[side]):f.hipPath);
      if(occluder){
        show(occluder,f.behindThigh);
        set(occluder,'transform','rotate('+(-f.lean)+')');
      }
      if(wrapClip)set(wrapClip,'x',320-520*f.wrap);
      if(between){
        set(between,'transform',f.j.back);
        set(upperWidth,'transform','scale('+(1/f.armDepth)+' 1)');
      }
      set(forward,'transform',f.j.farArm+' '+f.j.farHand);
      set(shadow,'rx',31+f.w*12+f.curl*20);set(shadow,'cx',id==='sit'||id==='sleep'?-6*f.w:(f.shadowX??0));
    }
    expressionAt(f);
    liquid(f,t);
    svg.classList.toggle('bones',$('bones').checked);
    if($('bones').checked){
      const inv=svg.getScreenCTM().inverse();
      for(const {points,line,pins} of skeleton){
        const coords=points.map(([g,x,y],i)=>{
          const visible=g===farHand&&f.front?farFront:g;
          const p=new DOMPoint(x,y).matrixTransform(inv.multiply(visible.getScreenCTM()));
          set(pins[i],'cx',p.x);set(pins[i],'cy',p.y);
          return p.x+','+p.y;
        });
        set(line,'points',coords.join(' '));
      }
    }
  };
}
function draw(t){
  time=Math.max(0,Math.min(endTime(),t));
  const f=sample(id,time,$('peak').checked,poke,offset);
  const air=id==='vine';
  const cx=close?f.x:640;
  const width=close?(air?488:362):1280;
  const ratio=svg.clientWidth/Math.max(1,svg.clientHeight);
  const height=close?Math.max(air?325:252,width/ratio):width/ratio;
  const w=Math.max(width,height*ratio);
  const bottom=close?floor+height*.20:360+height/2;
  if(comparing){
    // Both cameras use the exact same frame. Follow the hip even while
    // standing so a pause or a backwards seek never loses the seam.
    const [hx,hy]=f.legs[1][0];
    const h=detail?Math.max(68,106/ratio):Math.max(202,182/ratio);
    const x=detail?f.x+hx+5:f.x-6,y=detail?floor+hy+3:floor-h*.37;
    const box=[x-h*ratio/2,y-h/2,h*ratio,h].join(' ');
    set(svg,'viewBox',box);set(peer,'viewBox',box);
    otherPaint(time,f);
  }else set(svg,'viewBox',[cx-w/2,bottom-height,w,height].join(' '));
  paint(time,f);
  $('time').value=time;
  $('timecode').textContent=(time/1000).toFixed(2)+' / '+(endTime()/1000).toFixed(2)+' s';
  $('beat').textContent=timeline().filter(([at])=>at<=time).at(-1)[1];
}
function pause(value){paused=value;$('pause').textContent=value?'再生':'一時停止';}
function play(at){pause(false);draw(at);}
function markers(){
  $('time').max=endTime();
  $('marks').replaceChildren();
  for(const [t,label] of timeline()){
    const b=document.createElement('button');
    b.textContent=label;b.onclick=()=>play(t);$('marks').append(b);
  }
  for(const b of $('pokes').querySelectorAll('button'))set(b,'aria-pressed',b.dataset.kind===(poke??''));
}
function trigger(kind,single=false){
  if(single&&poke&&!paused&&time<pokeDuration[poke])return;
  offset=single?offset+time:0;
  poke=kind||null;
  once=single&&!!poke;
  if(poke)nextPoke=poke==='step'?'balance':'step';
  markers();
  play(0);
}
for(const b of $('pokes').querySelectorAll('button'))b.onclick=()=>trigger(b.dataset.kind);
function options(){
  Array.from($('options').children).forEach((panel,i)=>{
    for(const button of panel.querySelectorAll('button'))set(button,'aria-pressed',button.dataset.mode===sides[i]);
    panel.querySelector('p').textContent=hipOptions.find(([key])=>key===sides[i])[2];
  });
}
Array.from($('options').children).forEach((panel,i)=>{
  for(const [mode,label] of hipOptions){
    const button=document.createElement('button');
    button.dataset.mode=mode;
    button.textContent=mode==='base'?label:mode+' '+label;
    button.onclick=()=>{sides[i]=mode;options();draw(time);};
    panel.querySelector('.bar').append(button);
  }
});
$('detail').onclick=()=>{detail=!detail;$('detail').textContent=detail?'全身を見る':'腰を拡大';draw(time);};
$('swap').onclick=()=>{sides.reverse();options();draw(time);};
for(const button of $('frames').querySelectorAll('button'))button.onclick=()=>{pause(true);draw(+button.dataset.at);};
$('compare').onclick=()=>{if(!comparing)choose('sit',true);};
$('motions').onclick=()=>{if(comparing)choose('sit');};
function choose(key,compare=false){
  const preserve=key==='sit'&&id==='sit'&&comparing!==compare;
  comparing=compare;
  id=key;
  document.body.classList.toggle('comparing',comparing);
  set($('compare'),'aria-pressed',comparing);set($('motions'),'aria-pressed',!comparing);
  for(const name of ['detail','swap','frames','options','peer'])$(name).toggleAttribute('hidden',!comparing);
  $('zoom').hidden=comparing;
  peer.replaceChildren();
  if(comparing)options();
  poke=null;offset=0;once=false;nextPoke='step';
  $('pokes').hidden=id!=='idle';
  const [,title,tag,memo]=clips.find(([k])=>k===key);
  $('title').textContent=title;$('tag').textContent=tag;$('memo').textContent=memo;
  markers();
  for(const key of ['jump','face','drops','peak'])$(key).disabled=!canPeak(id);
  for(const button of $('list').querySelectorAll('button'))set(button,'aria-pressed',button.dataset.id===id);
  paint=character();
  otherPaint=comparing?character(peer,1):null;
  if(comparing)$('memo').textContent='左右で同じ動きを再生します。案を選んでも再生位置は変わりません。付け根の切れ目、靴の見え方、腰とのつながりを見比べてください。';
  if(preserve)draw(time);
  else if(comparing){pause(true);draw(2100);}
  else play(0);
}
clips.forEach(([key,label,tag],i)=>{
  const b=document.createElement('button');b.dataset.id=key;
  b.innerHTML='<b>'+num(i+1)+'</b><span>'+label+'<small>'+tag+'</small></span>';
  b.onclick=()=>choose(key);$('list').append(b);
});
function step(d){pause(true);draw(time+d*1000/60);}
$('pause').onclick=()=>{if(paused&&time>=endTime())draw(0);pause(!paused);};
$('again').onclick=()=>play(0);
$('jump').onclick=()=>{$('peak').checked=true;play(peakAt(id)-520);};
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('zoom').onclick=()=>{close=!close;$('zoom').textContent=close?'マップの縮尺で見る':'拡大して見る';draw(time);};
$('time').oninput=e=>{pause(true);draw(+e.target.value);};
for(const key of ['bones','peak','face','drops'])$(key).onchange=()=>draw(time);
window.addEventListener('resize',()=>draw(time));
document.addEventListener('keydown',e=>{
  if(e.target.matches('select')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space')$('pause').click();
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft')step(e.key==='ArrowRight'?1:-1);
  else if(/^[0-9]$/.test(e.key))choose(clips[(Number(e.key)||10)-1][0]);
  else return;
  e.preventDefault();
});
if(location.hash==='#hip')choose('sit',true);
else choose('sleep');
requestAnimationFrame(function tick(now){
  if(!paused){
    let t=time+Math.min(80,now-last)*speed();
    if(t>=endTime()){
      if(once){
        offset+=t;poke=null;once=false;markers();t=0;
      }else if($('repeat').checked)t%=endTime();
      else pause(true);
    }
    draw(t);
  }
  last=now;
  requestAnimationFrame(tick);
});
