import {layout,mountLandscape} from '../../src/map/stage.mjs';
import {restArt} from '../../src/map/rest-art.mjs';
import {sample} from '../../src/map/rest-poses.mjs';
import {bedRoute} from '../../src/map/rest-motion.mjs';
import {fissure,gaol,straw,studyDefs} from '../../src/map/cell-art.mjs';

const $=id=>document.getElementById(id),svg=$('stage');
const rocks=['桃色の裂け目','崩れた支柱','水の流れ'],rooms=['石のアーチ','古い独房','岩窟の牢'];
const gates=['奥のピンクの光を目印に、鋭く縦に割れた岩を重ねます。','折れた坑木の向こうは暗く、人が通った痕跡を残します。','裂け目から水が細く流れ、足元に青緑の光が溜まります。'];
const cells=['扉を左に開き、右奥の灯りで藁床を照らします。','低いまぐさと狭い扉。藁の上に使い古された赤い布を残します。','割れた自然石を壁にし、左に灯り、右に束ねた藁を置きます。'];
const crops={pair:[24,170,812,456.75],rest:[18,302,384,216],gate:[444,251,368,207],map:[0,0,1280,720]};
const scale=1.13,wait=-16,approach=480,full=7600;
let gate=0,rest=0,pose='sleep',view='pair',time=3600,playing=false,stamp=0;
let actor,render,walk,bed,foot,guide,position,raf;
const pressed=(selector,fn)=>document.querySelectorAll(selector).forEach(b=>b.setAttribute('aria-pressed',String(fn(b))));
function buttons(id,names,draw){
  $(id).innerHTML=names.map((n,i)=>`<button data-i="${i}"><svg viewBox="-133 -138 266 168" aria-hidden="true">${draw(i)}</svg>${'ABC'[i]} ${n}</button>`).join('');
}
function camera(v){
  view=v;
  svg.setAttribute('viewBox',crops[view].join(' '));
  pressed('#view button',b=>b.dataset.v===view);
}
function scene(){
  const tiles=['rest','gate','battle','event'].map((type,n)=>({id:String(n),type,i:n===3?1:0,total:n>1?2:1,layer:Math.min(2,n),cues:[],feeds:[]}));
  const paths=['1','2','3'].map(to=>({from:to==='1'?'0':'1',to,layer:to==='1'?0:1}));
  const plan=layout('cave',{tiles,paths,byId:Object.fromEntries(tiles.map(t=>[t.id,t])),origin:'0',now:4});
  position=plan.pos['0'];
  mountLandscape(svg,plan);
  svg.insertAdjacentHTML('afterbegin',studyDefs);
  foot=svg.querySelector('.footing');
  foot.lastElementChild.remove();
  foot.insertAdjacentHTML('beforeend',gaol(rest)+'<g id="straw"></g>');
  bed=svg.querySelector('#straw');
  svg.querySelector('[data-place="1"] .stand').innerHTML='<use href="#piece-floor"/>'+fissure(gate);
  actor=svg.querySelector('.actor');
  const local=document.createElementNS(svg.namespaceURI,'g');
  local.setAttribute('transform','scale(.8) translate(-640 -430)');
  actor.append(local);
  render=restArt(local,actor,pose==='empty'?'idle':pose,{local:true,drops:()=>false});
  actor.style.display=pose==='empty'?'none':'';
  svg.insertAdjacentHTML('beforeend','<g transform="translate('+position.x+' '+position.y+')" id="pins" stroke-width="1.2" stroke-dasharray="3 3" fill="none"></g>');
  guide=svg.querySelector('#pins');
  $('rockInfo').textContent=gates[gate];
  $('cellInfo').textContent=cells[rest];
  pressed('#rocks button',b=>Number(b.dataset.i)===gate);
  pressed('#cells button',b=>Number(b.dataset.i)===rest);
  pressed('#poses button',b=>b.dataset.p===pose);
  $('caption').textContent='休憩所　'+rooms[rest]+'　 /　脇道　'+rocks[gate];
  adjust();
}
function adjust(){
  const x=+$('bed').value;
  $('offset').textContent='+'+x+' px';
  bed.innerHTML=straw(rest,x);
  walk=bedRoute(x,wait);
  guide.innerHTML=`<path d="M${x} -95V20" stroke="#ffe393"/><circle cx="${x}" cy="-4" r="4" stroke="#fffbd2"/><path d="M${wait} -128V19" stroke="#a3f8e0"/>`;
  guide.style.display=$('guide').checked?'':'none';
  draw();
}
function draw(){
  const sleeping=pose==='sleep',start=sleeping?approach:0;
  const t=Math.max(0,time-start);
  const f=sample(pose==='empty'?'idle':pose,t,false);
  let x=wait;
  if(sleeping){
    const step=walk(Math.min(1,time/approach));
    if(time<approach)f.j=step.j;
    x=step.x;
  }
  actor.setAttribute('transform','translate('+(position.x+x)+' '+position.y+') scale('+scale+')');
  render(t,f);
  $('seek').max=full+start;
  $('seek').value=time;
  $('time').value=(time/1000).toFixed(2)+' 秒';
}
function tick(now){
  if(!playing)return;
  time+=Math.min(80,now-stamp);stamp=now;
  const max=+$('seek').max;
  if(time>=max){
    if($('loop').checked)time=0;
    else{time=max;pause();}
  }
  draw();
  if(playing)raf=requestAnimationFrame(tick);
}
function pause(){cancelAnimationFrame(raf);playing=false;$('play').textContent='再生';}
function play(){
  if(playing)return;
  playing=true;stamp=performance.now();$('play').textContent='一時停止';raf=requestAnimationFrame(tick);
}
function still(reset=false){
  pause();pose='sleep';time=3600;
  if(reset){gate=rest=0;$('bed').value=72;$('guide').checked=$('loop').checked=false;}
  camera(reset?'pair':'rest');scene();
}
buttons('rocks',rocks,fissure);
buttons('cells',rooms,i=>gaol(i)+straw(i,72));
$('rocks').onclick=e=>{const b=e.target.closest('button');if(!b)return;gate=+b.dataset.i;if(view==='rest')camera('gate');scene();};
$('cells').onclick=e=>{const b=e.target.closest('button');if(!b)return;rest=+b.dataset.i;if(view==='gate')camera('rest');scene();};
$('view').onclick=e=>{if(e.target.dataset.v)camera(e.target.dataset.v);};
$('poses').onclick=e=>{
  if(!e.target.dataset.p)return;
  pose=e.target.dataset.p;time=0;
  if(view==='gate')camera('rest');
  scene();if(pose==='empty')pause();else play();
};
$('play').onclick=()=>{if(playing)pause();else{if(pose==='empty'){pose='sleep';time=0;scene();}if(time>=+$('seek').max||time===3600)time=0;play();}};
$('seek').oninput=e=>{pause();time=+e.target.value;draw();};
$('bed').oninput=adjust;$('guide').onchange=adjust;
$('reset').onclick=()=>{pause();time=0;draw();};
$('defaults').onclick=()=>still(true);
$('still').onclick=()=>still();
still(true);
