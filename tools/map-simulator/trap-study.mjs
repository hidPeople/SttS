import {layout,mountLandscape} from '../../src/map/stage.mjs';
import {trapPose,scale,arrival,duration} from '../../src/map/trap-pose.mjs';

import {trapArt} from '../../src/map/trap-art.mjs';
import {MAP_TRAPS} from '../../src/data/map.ts';
const skip=kind=>kind==='pool'?1970-MAP_TRAPS.pool.holdMs:0;
const traps={
  mist:['発情','左右の石の隙間から交互に霧が吹き出します。手で口を覆って咳き込み、腕を身体に寄せたまま先へ進みます。','甘い匂いに気づいて、慌てて息を止めた。\nもう遅い。歩くたび、身体の奥にこもった熱が増していく。'],
  pool:['媚薬状態 3T','腰まで沈む間の腕の動きを切り替えられます。岸に上がると、脚を伝った雫が落ちます。','浅い水たまりだと思って踏み込んだ途端、腰まで沈み込んだ。\n這い上がっても、肌に絡んだ甘い雫が拭いきれない。'],
  vine:['快感値 +6','足元でうねる触手が四肢を捕らえます。手足が離れると落下し、膝をついて座り込んでから立ち上がります。','石畳の隙間から伸びた触手が、手足に巻きついた。\nようやく振りほどいたのに、まだ肌の上を何かが這う気がする。']
};
const $=id=>document.getElementById(id),root=$('stage');
const a={id:'a',x:300,y:430,s:1,layer:0,feeds:[],cues:[]},b={...a,id:'b',x:980,type:'rest',layer:1};
mountLandscape(root,layout('cave',{tiles:[a,b],paths:[{from:'a',to:'b',layer:0}],byId:{a,b},origin:'a',now:1},(_,t)=>t));
const set=(el,key,value)=>el.setAttribute(key,value);
let kind,time=0,paused=false,close=false,last=performance.now(),art;
function draw(now){
  const t=now+skip(kind)*Math.min(1,Math.max(0,(now-2110)/Math.max(1,MAP_TRAPS.pool.holdMs)));
  const frame=trapPose(kind,t,$('style').value);
  const x=frame.x;
  art.draw(t,frame,{x,y:430,s:scale},{x:640,y:430});
  // Stay level during the drop so the floor and impact remain visible.
  set(root,'viewBox',close?`${x-250} ${kind==='vine'?174:213} 500 281.25`:'0 0 1280 720');
  $('caption').hidden=t<arrival(kind)+100;
  $('time').value=now;
  $('clock').value=(now/1000).toFixed(2)+' s';
}
function select(id){
  kind=id;
  $('swim').hidden=id!=='pool';
  $('time').max=duration(id)-skip(id);
  $('after').textContent=({mist:'腕を下ろす直前から',pool:'岸に上がる前から',vine:'落下直前から'})[id];
  for(const el of document.querySelectorAll('[data-id]'))set(el,'aria-pressed',el.dataset.id===id);
  const [effect,note,line]=traps[id];
  $('info').textContent=note;
  $('badge').textContent=effect;
  $('caption').textContent=line;
  art?.dispose();
  art=trapArt(root.querySelector('.actor'),kind);
  play(0);
}
function play(t){
  paused=false;time=t;$('pause').textContent='一時停止';draw(t);
}
for(const el of document.querySelectorAll('[data-id]'))el.onclick=()=>select(el.dataset.id);
$('again').onclick=()=>play(0);
$('hit').onclick=()=>play(kind==='pool'?1060:1350);
$('after').onclick=()=>play(({mist:2450,pool:4180-skip('pool'),vine:3280})[kind]);
$('style').onchange=()=>draw(time);
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'再生':'一時停止';};
$('time').oninput=e=>{paused=true;$('pause').textContent='再生';draw(time=Number(e.target.value));};
$('zoom').onclick=()=>{close=!close;set($('zoom'),'aria-pressed',close);$('zoom').textContent=close?'全体表示':'キャラを拡大';draw(time);};
select('mist');
requestAnimationFrame(function frame(now){
  if(!paused)draw(time=(time+Math.min(70,now-last)*Number($('speed').value))%(duration(kind)-skip(kind)));
  last=now;requestAnimationFrame(frame);
});
