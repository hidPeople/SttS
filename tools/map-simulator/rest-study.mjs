import {hipOptions,bindHipStudy,secondStage} from './hip-study.mjs';
import {layout,mountLandscape} from '../../src/map/stage.mjs';
import {restArt} from '../../src/map/rest-art.mjs';
import {trapArt} from '../../src/map/trap-art.mjs';
import {clips,canPeak,peakAt,sample,duration,pokeDuration} from './rest-poses.mjs';

const $=id=>document.getElementById(id),svg=$('stage');
const set=(node,k,v)=>node.setAttribute(k,v);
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
  const hip=comparing?bindHipStudy(actor):null;
  return restArt(svg,actor,id,{prefix,vine,onPoke:()=>trigger(nextPoke,true),
    hip:hip?f=>hip(f,sides[side]):null,offset:()=>offset,face:()=>$('face').value,
    drops:()=>$('drops').checked&&$('peak').checked,bones:()=>$('bones').checked});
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
