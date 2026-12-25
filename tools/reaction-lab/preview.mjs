import {sample,timeline,cueList,variants} from './timing.mjs';
import {loadStage,sceneMotion,paintStage,panel} from './stage.mjs';
import {reactionStyles as styles,cryNames} from '../data-editor/public/reaction-labels.js';
import {bands} from './rules.mjs';
import {EP_HEART_EFFECT} from '../../src/data/epPresentation.ts';
const $=id=>document.getElementById(id),rows=__ROWS__,voices=__VOICES__,poses=__PORTRAITS__;
const names={normal:'通常',...cryNames};
const panels=[...document.querySelectorAll('figure')],draw=panels.map(p=>panel(p.querySelector('canvas')));
const scene=document.createElement('canvas');scene.width=1920;scene.height=1080;
const ctx=scene.getContext('2d');
const audio=new Audio(),settings=structuredClone(variants);
const option=(dest,name,value)=>$(dest).add(new Option(name,value));
bands.slice(1).forEach((label,i)=>option('rank',(i+1)+'　'+label,i+1));
$('rank').value=5;
option('trial','自動・本体用JSON','');
for(const [id,name] of Object.entries(styles))option('trial',name,id);
for(const name of poses)option('portrait',name.replace('Succubus_',''),name);
$('portrait').value='Succubus_normal_idle_1';
option('voice','なし・標準の点滅','');
voices.forEach(({name,index},i)=>option('voice',name.replace('.mp3','')+'　#'+index,i));
const defaultVoice=voices.findIndex(v=>v.name.startsWith('47_')&&v.climax.start-v.start>1100);
if(defaultVoice>=0)$('voice').value=defaultVoice;
option('other','単独で表示','');
const knobs=[['x','位置 X',100,660,1,'px'],['y','位置 Y',140,485,1,'px'],['jitter','位置の揺らぎ',0,85,1,'px'],['scale','大きさ',65,145,1,'%'],
  ['hold','表示時間',300,3000,10,'ms'],['delay','絶頂の遅延',-300,700,10,'ms'],['gap','左右の間隔',80,290,1,'px']];
const descriptions=['次が出るときに、前の吹き出しを閉じます。','2か所を交互に使い、前の台詞を残します。','前の台詞が残っていて同じ枠が続くと、先の輪郭で2つまで連結します。違う枠は交代します。'];
let previewStill=false,active=2,seed=32,options,track,cues=[],time=0,cut,motion,playing=false,ctrl=false,ready=false,last=0,raf,shown=-1;
const speed=()=>Math.min(4,+$('speed').value*(ctrl?3:1));
const seconds=t=>(t/1000).toFixed(2)+'s';
const err=message=>$('error').textContent=message;
function rebuildCues(){
  if(!track)return;
  cues=settings.map(s=>cueList(track.events,s));
  track.originalTotal??=track.total;
  track.total=Math.max(track.originalTotal,...cues.map(c=>c.at(-1).end+250));
  $('scrub').max=Math.ceil(track.total);
  [...$('rail').children].forEach((mark,i)=>{
    mark.style.flex=((track.events[i+1]?.start??track.total)-track.events[i].start)+' 1 0';
  });
  drawAt(time);
}
function edit(){
  $('sync').value=settings[active].after?'end':'start';
  $('about').textContent=descriptions[active];
  $('knobs').replaceChildren();
  for(const [id,label,min,max,step,unit] of knobs){
    if(id==='gap'&&active!==1)continue;
    const row=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
    row.className='knob';
    Object.assign(input,{type:'range',min,max,step,value:settings[active][id]});
    output.textContent=input.value+unit;
    input.oninput=()=>{
      settings[active][id]=+input.value;output.textContent=input.value+unit;
      rebuildCues();
    };
    row.append(label,input,output);$('knobs').append(row);
  }
}
function choose(index){
  const previous=active;
  active=index;
  if($('other').value===String(index))$('other').value=previous;
  [...$('tabs').children].forEach((button,i)=>button.classList.toggle('active',i===active));
  [...$('other').options].forEach(option=>option.disabled=option.value===String(active));
  edit();compare();
}
function compare(){
  const dual=$('other').value!=='';
  panels[1].hidden=!dual;$('frames').classList.toggle('dual',dual);
  panels[0].querySelector('figcaption').textContent=settings[active].name;
  panels[1].querySelector('figcaption').textContent=settings[+$('other').value].name;
  drawAt(time);
}
variants.forEach(({name},i)=>{
  const button=document.createElement('button');
  button.textContent='ABC'[i]+'　'+name;button.onclick=()=>choose(i);$('tabs').append(button);
  option('other',name,i);
});
const title=(step,i)=>i<2?step.f.event:step.r.flash===0?'一括処理':i+'回目・点滅'+step.r.flash+'回';
function drawAt(t){
  if(!ready||!track)return;
  time=Math.max(0,Math.min(track.total,t));
  $('scrub').value=time;$('time').textContent=seconds(time)+' / '+seconds(track.total);
  const current=track.events.findLastIndex(e=>e.start<=time);
  if(current!==shown){
    shown=current;
    const step=track.events[current];
    $('phase').textContent=title(step,current)+'　強さ '+step.f.level;
    $('frameName').textContent=styles[step.card.bubble]+'　'+names[step.card.cry];
    $('quote').textContent=step.r.text;
    for(const id of ['list','rail'])[...$(id).children].forEach((el,i)=>el.classList.toggle('on',i===current));
    const list=$('list'),el=list.children[current];
    if(el.offsetLeft-list.offsetLeft<list.scrollLeft||el.offsetLeft-list.offsetLeft+el.offsetWidth>list.scrollLeft+list.clientWidth)
      list.scrollLeft=el.offsetLeft-list.offsetLeft-12;
  }
  paintStage(ctx,time,track,$('portrait').value,options.mode,options.rank,motion(time));
  const render=(index,i)=>draw[index](scene,cues[i],settings[i],time,$('vertical').checked,$('guides').checked);
  render(0,active);
  if(!panels[1].hidden)render(1,+$('other').value);
}
function syncAudio(){
  audio.pause();
  if(!playing||!cut||!$('sound').checked||time>=cut.end-cut.start)return;
  if(audio.dataset.name!==cut.name){
    audio.dataset.name=cut.name;
    audio.src='../../assets/voice/'+encodeURIComponent(cut.name);
  }
  audio.volume=+$('volume').value/100;audio.playbackRate=speed();
  audio.currentTime=(cut.start+time)/1000;
  audio.play().catch(e=>{if(e.name!=='AbortError')err('音声を再生できません。assets/voice のファイルを確認してください。')});
}
function play(value){
  if(!ready)return;
  cancelAnimationFrame(raf);
  if(value&&(previewStill||time>=track.total)){previewStill=false;drawAt(0)}
  playing=value;last=performance.now();
  $('play').textContent=value?'Ⅱ 停止':'▶ 再生';
  syncAudio();
  if(value)raf=requestAnimationFrame(tick);
}
function tick(now){
  const t=time+Math.max(0,now-last)*speed();last=now;
  if(cut&&!audio.paused){
    if(t>=cut.end-cut.start)audio.pause();
    else if(!audio.seeking&&Math.abs(audio.currentTime*1000-cut.start-t)>110)audio.currentTime=(cut.start+t)/1000;
  }
  if(t>=track.total){
    drawAt($('loop').checked?0:track.total);
    play($('loop').checked);return;
  }
  drawAt(t);raf=requestAnimationFrame(tick);
}
function seek(t){
  previewStill=false;drawAt(t);last=performance.now();syncAudio();
}
function rebuild(reset=true){
  if(!ready)return;
  const resume=playing;
  play(false);err('');
  const mode=$('mode').value,solo=['below','holdBelow'].includes(mode);
  const peak=mode==='peak'||mode==='stored';
  $('prime').disabled=!mode.startsWith('hold');
  $('count').disabled=!peak;
  $('voice').disabled=!peak;
  for(const o of $('rank').options)o.disabled=solo&&+o.value>4;
  if(solo&&+$('rank').value>4)$('rank').value=4;
  const states=[$('state').value,$('gag').checked?'Gagged':'',mode==='stored'?'我慢値あり':'',
    $('prime').checked&&!$('prime').disabled?'素数':''].filter(Boolean);
  options={seed,mode,states,source:$('source').value,rank:+$('rank').value,count:+$('count').value};
  cut=peak&&$('voice').value!==''?voices[+$('voice').value]:null;
  $('sound').disabled=!cut;
  $('cut').textContent=cut?'開始 '+seconds(cut.start)+'　主区間まで '+seconds(cut.climax.start-cut.start)+'　長さ '+seconds(cut.end-cut.start):'音声なし';
  const steps=sample(rows,options);
  if(!steps.length){err('現在の組み合わせには候補がありません。');return}
  if($('trial').value)for(const step of steps)step.card.bubble=$('trial').value;
  track=timeline(steps,cut,EP_HEART_EFFECT.travelDuration,$('fast').checked);
  motion=sceneMotion(track,cut);
  shown=-1;
  $('list').replaceChildren();$('rail').replaceChildren();
  track.events.forEach((step,i)=>{
    const item=document.createElement('button'),head=document.createElement('small'),sub=document.createElement('strong');
    head.textContent=seconds(step.start)+'　'+title(step,i);
    sub.textContent=styles[step.card.bubble]+' ・ '+names[step.card.cry];
    item.append(head,sub,step.r.text);
    const mark=document.createElement('button');
    mark.textContent=i===0?'被快感':i===1?'初回':i;
    mark.title=head.textContent;
      item.onclick=()=>{play(false);seek(step.start+Math.min(400,((track.events[i+1]?.start??track.total)-step.start)*.65))};
    mark.onclick=()=>seek(step.start);
    $('list').append(item);$('rail').append(mark);
  });
  if(reset){previewStill=!resume;time=resume?0:550}
  rebuildCues();if(resume)play(true);
}
$('play').onclick=()=>play(!playing);
$('restart').onclick=()=>{seek(0);play(true)};
$('reroll').onclick=()=>{seed++;rebuild();play(true)};
$('reset').onclick=()=>{settings[active]={...variants[active]};edit();rebuildCues()};
$('skip').onclick=()=>{if(!ready)return;const next=track.events.find(s=>s.start>time+1);seek(next?next.start+(playing?0:260):track.total)};
for(const figure of panels)figure.onclick=$('skip').onclick;
$('sync').onchange=()=>{settings[active].after=$('sync').value==='end';rebuildCues()};
$('other').onchange=compare;
$('scrub').oninput=()=>{play(false);seek(+$('scrub').value)};
$('sound').onchange=syncAudio;
$('volume').oninput=()=>audio.volume=+$('volume').value/100;
$('speed').onchange=()=>audio.playbackRate=speed();
for(const id of ['source','count','mode','state','rank','voice','gag','prime','fast'])$(id).onchange=()=>rebuild();
$('trial').onchange=()=>rebuild(false);
for(const id of ['guides','vertical'])$(id).onchange=()=>drawAt(time);
$('portrait').onchange=async()=>{await loadStage($('portrait').value);drawAt(time)};
window.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();play(!playing)}
  if(e.key==='Control'&&!ctrl){ctrl=true;audio.playbackRate=speed()}
});
window.addEventListener('keyup',e=>{if(e.key==='Control'){ctrl=false;audio.playbackRate=speed()}});
window.addEventListener('blur',()=>{ctrl=false;play(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
async function init(){
  await loadStage($('portrait').value);
  choose(2);ready=true;rebuild();
}
init().catch(e=>{err('読み込みに失敗しました。'+e.message);console.error(e)});
