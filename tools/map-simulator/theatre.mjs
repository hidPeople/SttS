import {mapSession} from './app.mjs';
import {defaults} from './graph.mjs';
import {names,battleSample,mixedSample,mergeSample,partialSample} from './simulation.mjs';
import {themes,stageThemes} from './prison-art.mjs';
import {setupCues} from './cue-editor.mjs';
import {chooseCues} from './encounter-cues.mjs';
import {setupHud} from './hud.mjs';
import {setupSurvey} from './survey.mjs';
import {idlePlayer} from './walker.mjs';
import {snapshot,surveyView} from './projection.mjs';
import {accents} from './paper-art.mjs';
import {layout,mountLandscape,setFocus,transition} from './stage.mjs';

const $=id=>document.getElementById(id);
const session=mapSession();
const weights=setupCues(session,()=>{
  if(last){
    last=structuredClone(last);
    for(const view of [last.before,last.after])for(const tile of view.tiles)
      tile.cues=chooseCues(tile.enemies,tile.cueSeed,weights());
  }
  show();
});
const take=()=>snapshot(session.run,session.config,session.inspect,weights());
const scene=$('scene'),svg=$('picture'),choices=$('spots'),decision=$('decision');
const hud=setupHud();
let mode=stageThemes[1],busy=false,plan,active,last,overview;
idlePlayer(svg,()=>overview);
const canSurvey=()=>!busy&&!overview&&session.run.s.phase==='move'&&(mode==='side'||!!themes[mode]);
const survey=setupSurvey(()=>surveyView(session.run,session.config,session.inspect,weights()),()=>mode,canSurvey,()=>active);
const canPan=()=>canSurvey()&&(plan.view.now>0||plan.view.tiles.some(t=>t.layer>1));
const original=$('views').querySelector('[data-mode=side]');
Object.entries(themes).forEach(([id,theme],i)=>{
  const button=document.createElement('button');
  button.dataset.mode=id;
  const stage=Object.keys(stageThemes).find(n=>stageThemes[n]===id);
  button.innerHTML='<b>A'+(i+1)+'</b> '+theme.name+(stage?' <small>ST.'+stage+'</small>':'');
  if(stage)button.title='第'+stage+'ステージ用の背景。マップと敵は第1ステージのまま比較します。';
  original.before(button);
});

const brush=new Image();
brush.onload=()=>{
  const canvas=document.createElement('canvas');
  canvas.width=360; canvas.height=88;
  const ctx=canvas.getContext('2d');
  for(let j=0;j<7;j++)for(let i=0;i<5;i++)
    ctx.drawImage(brush,672,((i+j)%3+3)*28,96,28,i*67+(j%3)*5,j*10,84,28);
  scene.style.setProperty('--chalk','url("'+canvas.toDataURL()+'")');
};
brush.src=__BRUSH__;

const resize=()=>scene.style.setProperty('--zoom',Math.min($('exhibit').clientWidth/1280,$('exhibit').clientHeight/720));
new ResizeObserver(resize).observe($('exhibit'));
function info(view){
  const {hp,loot,wounds,tired}=view.summary;
  const notches=Array.from({length:view.depth},(_,i)=>'<i class="'+(i<view.now?'on':'')+'"></i>').join('');
  $('where').innerHTML=`${view.place}　<span>深度 ${view.now} / ${view.depth}</span><div class="notches">${notches}</div>`;
  hud(hp,session.maxHp);
  const statuses=['✦ 報酬 '+loot,view.effect,wounds?'負傷 ×'+wounds:'',tired?'疲労 ×'+tired:''].filter(Boolean);
  $('status').innerHTML=statuses.length?'<span>'+statuses.join('　')+'</span>':'';
  $('runSeed').textContent='シード　'+session.seed;
  $('runSeed').title='シード　'+session.seed;
}
function highlight(id){
  if(busy)return;
  active=id;
  svg.style.setProperty('--route-blur',$('defocus').value+'px');
  const tile=plan.view.byId[id];
  if(!survey.focus()){
    setFocus(svg.querySelector('.world'),plan,id,+$('defocus').value);
    for(const el of choices.children){
      el.classList.toggle('hot',el.dataset.id===id);
      el.style.opacity=!tile||tile.route.includes(el.dataset.id)?1:.44;
    }
  }
  let hint='進路を選択　クリック・数字キー'+(canPan()?'　　左右ドラッグで前後を見渡す':'');
  if(tile){
    const details=[tile.road&&tile.road!=='道中の罠'?'道中の罠　'+tile.road:tile.road,names[tile.type]||'未判明',tile.risk?'危険度 '+tile.risk:null,
      tile.side,tile.trap].filter(Boolean);
    hint=details.join('　／　');
  }else if(plan.view.log.includes('帰還'))hint=plan.view.log;
  $('caption').textContent=hint;
}
function targets(view){
  choices.replaceChildren();
  for(const t of view.tiles.filter(t=>t.layer===2)){
    const {x,y}=plan.pos[t.id];
    const label=document.createElement('span');
    label.className='distant';
    label.dataset.id=t.id;
    label.style.cssText=`left:${x}px;top:${y+13}px`;
    label.textContent=t.name;
    choices.append(label);
  }
  for(const t of view.options){
    const {x,y,s}=plan.pos[t.id];
    const button=document.createElement('button');
    button.className='spot';
    button.dataset.id=t.id;
    const h=mode==='book'?151:mode==='hall'?218:175;
    button.style.cssText=`left:${x}px;top:${y+50}px;height:${h}px;width:${Math.round(245*s)}px;--accentInk:${accents[t.type]}`;
    const extra=[t.road?'⚠ 道中の罠':'',t.side].filter(Boolean).join(' ・ ');
    button.innerHTML=`<span class="brush"><span class="number">${t.i+1}</span>${names[t.type]||'未判明'}${t.risk?'<b>危険度 '+t.risk+'</b>':''}${extra?'<small>'+extra+'</small>':''}</span>`;
    button.onpointerenter=button.onfocus=()=>highlight(t.id);
    button.onpointerleave=button.onblur=()=>{if(active===t.id)highlight(null);};
    button.onclick=()=>act(t.id);
    choices.append(button);
  }
}
function show(preserve=false){
  survey.close();
  busy=false;
  const view=take();
  plan=layout(mode,view);
  scene.className=mode;
  scene.classList.toggle('canSurvey',canSurvey());
  info(view);
  if(!preserve)mountLandscape(svg,plan);
  svg.displayed=view;
  for(const el of document.querySelectorAll('#views select'))el.disabled=false;
  $('gear').disabled=false;
  const canMove=view.phase==='move';
  choices.hidden=$('caption').hidden=!canMove;
  decision.hidden=canMove;
  if(canMove){
    targets(view);
  }else{
    choices.replaceChildren();
    decision.innerHTML=$('step').innerHTML;
    decision.querySelector('details')?.remove();
    if(view.notice){
      const notice=document.createElement('div');
      notice.className='notice';
      notice.textContent=view.notice;
      decision.prepend(notice);
    }
    for(const button of decision.querySelectorAll('[data-action]'))button.className='answer';
    if(['clear','end'].includes(view.phase)){
      const restart=document.createElement('button');
      restart.className='answer';
      restart.textContent='最初から';
      restart.onclick=()=>reset('restart');
      decision.append(restart);
    }
  }
  highlight(null);
  for(const el of document.querySelectorAll('#views button,#director button'))el.disabled=false;
  $('again').disabled=!last;
  $('survey').disabled=!canPan();
  $('survey').title='左にドラッグで先へ、右にドラッグで通ってきた道へ。暗い道は選ばなかった分岐です。';
  $('again').textContent='▶ 移動を再生';
  $('lastStep').disabled=!session.run.history.length;
}
function animate({before,after,id},replay=false){
  survey.close();
  busy=true;
  for(const el of document.querySelectorAll('#views select'))el.disabled=true;
  $('gear').disabled=true;
  $('again').textContent=replay?'▶ 再生中…':'移動中…';
  scene.classList.add('moving');
  for(const el of document.querySelectorAll('#views button,#director button'))el.disabled=true;
  info(before);
  transition(svg,layout(mode,before),layout(mode,after),id,+$('rate').value,+$('defocus').value,
    keep=>show(keep&&JSON.stringify(after)===JSON.stringify(take())));
}
function act(id){
  if(busy)return;
  if(survey.active){
    if(plan.view.options.some(t=>t.id===id))survey.home(()=>act(id));
    return;
  }
  const before=plan.view;
  if(!session.act(id))return;
  const after=take();
  if(before.phase==='move'||before.side!==after.side){
    last={before,after,id};
    animate(last);
  }else show();
}
decision.onclick=e=>{
  const button=e.target.closest('button[data-action]');
  if(button)act(button.dataset.action);
};
function reset(method,sample){
  if(busy)return;
  session[method](sample); last=null; show();
}
$('foePath').onclick=()=>reset('example',battleSample);
$('mixPath').onclick=()=>reset('example',mixedSample);
$('mergePath').onclick=()=>reset('example',mergeSample);
$('partialPath').onclick=()=>reset('example',partialSample);
$('samplePath').title='初期設定・シード0059の最初の戦闘に勝利した地点から開始します。現在の設定と進行はリセットされます。';
$('samplePath').onclick=()=>reset('example');
$('lastStep').onclick=()=>reset('undo');
$('resetPath').onclick=()=>reset('restart');
$('again').onclick=()=>{if(!busy&&last)animate(last,true);};
$('again').title='直前の移動をこの演出で再生します。進行や戦闘結果は変わりません。';
$('defocus').oninput=()=>highlight(active);
$('expand').onclick=()=>{
  $('expand').textContent=document.body.classList.toggle('wide')?'元に戻す':'画面を広げる';
  resize();
};
// Changing a sight slider on the overview updates the live config in place.
const overviewKey=()=>JSON.stringify([session.run.s,session.config,session.inspect]);
function select(value){
  if(busy)return;
  survey.close();
  const simple=value==='overview';
  for(const b of document.querySelectorAll('#views button[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===value);
  document.body.classList.toggle('showcase',!simple);
  document.body.classList.toggle('overview',simple);
  if(simple){
    overview={run:session.run,key:overviewKey()};
    session.showOverview();
  }else{
    if(overview&&(session.run!==overview.run||overview.key!==overviewKey()))last=null;
    overview=null;mode=value;
    $('hint').hidden=true;
    resize();show();
  }
}
for(const button of document.querySelectorAll('#views button'))button.onclick=()=>select(button.dataset.mode);
document.addEventListener('keydown',e=>{
  if(busy||e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){
    if(survey.active)survey.home();
    else if(overview)select(mode);
    else if(document.body.classList.contains('wide'))$('expand').click();
    return;
  }
  if(overview||plan.view.phase!=='move'||e.target.matches('input,select'))return;
  const tile=plan.view.options[Number(e.key)-1];
  if(tile)act(tile.id);
});
if([{seed:'0059'},battleSample,mixedSample,mergeSample,partialSample].some(sample=>
  session.seed===sample.seed&&JSON.stringify(session.config)===JSON.stringify({...defaults,...sample.settings}))){
  session.act('1-0');session.act('win');
}
select(mode);
