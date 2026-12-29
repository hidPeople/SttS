import {sample,cardRun,timeline,cueList,variants,defeatPlayback} from './timing.mjs';
import {REACTION_UI} from '../../src/data/reactions.ts';
import {studioPlacements,studioPlacementPatch,storageKey,placementPatch,savePlacements,restorePlacements} from './placement-settings.mjs';
import {loadStage,sceneMotion,paintStage,panel,preparePortraits} from './stage.mjs';
import {reactionStyles as styles,cryNames} from '../data-editor/public/reaction-labels.js';
import {bands} from './rules.mjs';
import {EP_HEART_EFFECT} from '../../src/data/epPresentation.ts';
const $=id=>document.getElementById(id),rows=__ROWS__,voices=__VOICES__,poses=__PORTRAITS__,hoverPools=__HOVER_POOLS__;
const names={normal:'通常',...cryNames};
const panels=[...document.querySelectorAll('figure')],draw=panels.map(p=>panel(p.querySelector('canvas')));
const scene=document.createElement('canvas');scene.width=1920;scene.height=1080;
const ctx=scene.getContext('2d');
const audio=new Audio();
let snapshot;
import { switches,tuningFields } from '../../src/models/reactionTuning.mjs';
const host=__STUDIO__?window.frameElement.reactionStudio:null;
if(!__STUDIO__)try{snapshot=localStorage.getItem(storageKey)}catch{saveStatus('保存不可・JSON出力推奨',true)}
const {settings,active:initial}=__STUDIO__?studioPlacements(host):restorePlacements(snapshot);
const option=(dest,name,value)=>$(dest).add(new Option(name,value));
bands.slice(1).forEach((label,i)=>option('rank',(i+1)+'　'+label,i+1));
$('rank').value=5;
option('trial',__STUDIO__?'自動・吹き出しルール':'自動・本体用JSON','');
for(const [id,name] of Object.entries(styles))option('trial',name,id);
option('portrait','自動・プロローグ','');
for(const name of poses)option('portrait',name.replace('Succubus_',''),name);
option('voice','なし・標準の点滅','');
voices.forEach(({name,index},i)=>option('voice',name.replace('.mp3','')+'　#'+index,i));
const defaultVoice=voices.findIndex(v=>v.name.startsWith('47_')&&v.climax.start-v.start>1100);
if(defaultVoice>=0)$('voice').value=defaultVoice;
option('other',__STUDIO__?'編集中のみ':'単独で表示','');
const knobs=[['x','位置 X',100,660,1,'px'],['y','位置 Y',140,485,1,'px'],['jitter','位置の揺らぎ',0,85,1,'px'],['scale','大きさ',65,145,1,'%'],
  ['hold','表示時間',300,3000,10,'ms'],['delay','絶頂の遅延',-300,700,10,'ms'],['gap','左右の間隔',80,290,1,'px']];
const descriptions=['次が出るときに、前の吹き出しを閉じます。','2か所を交互に使い、前の台詞を残します。','前の台詞が残っていて同じ枠が続くと、先の輪郭で2つまで連結します。違う枠は交代します。'];
let previewStill=false,active=initial,seed=32,options,track,cues=[],time=0,cut,motion,playing=false,ctrl=false,ready=false,last=0,raf,shown=-2;
let audioStarted=false,portraits=[],loading=0,revision=0;
const speed=()=>Math.min(4,+$('speed').value*(ctrl?3:1));
const seconds=t=>(t/1000).toFixed(2)+'s';
const err=message=>$('error').textContent=message;
const regularCardHint=$('cardHint').textContent;
let saveTimer,lastAuto=initial;
if(__STUDIO__)host.connect(()=>studioPlacementPatch(settings[active]));
function saveStatus(text,warn=false){
  $('saveStatus').textContent=text;
  $('saveStatus').classList.toggle('warn',warn);
}
function save(){
  clearTimeout(saveTimer);saveTimer=undefined;
  if(__STUDIO__)host.changed();
  else try{
    localStorage.setItem(storageKey,savePlacements(settings,lastAuto));
    saveStatus('自動保存済み');
  }catch{saveStatus('保存不可・JSON出力推奨',true)}
}
function updateSetting(key,value,dragging=false){
  settings[active][key]=value;
  if(settings[active].type==='auto'){
    if(__STUDIO__)host.changed();
    else if(dragging){
      if(!saveTimer)saveStatus('保存中');
      clearTimeout(saveTimer);saveTimer=setTimeout(save,200);
    }else save();
  }
  if(key==='transparent')drawAt(time);
  else rebuildCues(active);
}
window.addEventListener('pagehide',()=>{if(saveTimer)save()});
if(!__STUDIO__)$('exportPlacement').onclick=()=>{
  const patch=placementPatch(settings,active);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(patch,null,2)+'\n'],{type:'application/json'}));
  link.download='吹き出し自動配置'+(active===3?'Ⅰ':'Ⅱ')+'-本体用.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),3000);
};
function rebuildCues(changed){
  if(!track||loading)return;
  const visible=[active,...($('other').value===''?[]:[+$('other').value])];
  for(const i of visible)if(changed==null||i===changed)cues[i]=cueList(track.events,settings[i]);
  track.originalTotal??=track.total;
  track.total=track.fixed?track.originalTotal:Math.max(track.originalTotal,...visible.flatMap(i=>cues[i].map(c=>Number.isFinite(c.end)?c.end+250:(c.joinAt??c.start)+2300)));
  $('scrub').max=Math.ceil(track.total);
  $('rail').style.paddingLeft=(track.events[0].start/track.total*100)+'%';
  [...$('rail').children].forEach((mark,i)=>{
    mark.style.flex=((track.events[i+1]?.start??track.total)-track.events[i].start)+' 1 0';
  });
  drawAt(time);
}
function sliders(dest,fields){
  $(dest).replaceChildren();
  for(const [id,label,min,max,step,unit] of fields){
    const row=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
    row.className='knob';
    Object.assign(input,{type:'range',min,max,step,value:settings[active][id]});
    const readout=()=>id==='hold'&&settings[active].type==='auto'?(+input.value/1000).toFixed(1)+' 秒':input.value+unit;
    output.textContent=readout();
    input.oninput=()=>{
      output.textContent=readout();
      updateSetting(id,+input.value,true);
    };
    row.append(label,input,output);$(dest).append(row);
  }
}
function variantName(s){
  if(s.type!=='auto')return s.name;
  return s.name+{common:'（全立ち絵で共通）',follow:'（立ち絵と重なったら移動）',forecast:'（処理ごとに先読み）'}[s.movement];
}
function refreshNames(){
  if(!__STUDIO__)for(const el of document.querySelectorAll('#tabs button, #other option')){
    if(el.value!==''&&settings[+el.value].type==='auto')el.textContent=variantName(settings[+el.value]);
  }
  $('editing').textContent=variantName(settings[active]);
  panels[0].querySelector('figcaption').textContent=variantName(settings[active]);
  panels[1].querySelector('figcaption').textContent=$('other').value===''?'':variantName(settings[+$('other').value]);
}
const placementCheckboxes=[...switches,'join','behind','behindUsesSpill','behindSameRight','behindIgnoreLog','ignorePrevious'];
function showBodyControls(){
  if(settings[active].type!=='auto')return;
  const vertical=$('vertical').checked;
  $('verticalGuard').hidden=!vertical;
  $('horizontalGuard').hidden=vertical;
  $('overlapHint').hidden=$('horizontalBody').value!=='overlapVac';
  sliders('bodySize',[[vertical?'body':'horizontalBodyScale','身体の楕円',0,160,1,'%']]);
}
function edit(){
  const s=settings[active],auto=s.type==='auto';
  if(!__STUDIO__&&auto)$('exportPlacement').textContent=(active===3?'Ⅰ':'Ⅱ')+' の本体用JSONを出力';
  $('sync').value=s.after?'end':'start';
  refreshNames();
  $('about').textContent=__STUDIO__?'「本体と並べて比較」では同じ台詞・立ち絵・抽選値で配置と表示設定の差を確認できます。':
    auto?'Ⅰ・Ⅱは別々に調整できます。位置の抽選と台詞は同じ条件で比較します。':descriptions[active];
  $('auto').hidden=!auto;
  if(!__STUDIO__)$('copy').hidden=!auto;
  sliders('knobs',knobs.filter(([id])=>auto?id==='delay':id!=='gap'||active===1));
  if(!auto)return;
  for(const key of placementCheckboxes)$(key).checked=s[key];
  for(const key of ['life','movement','hoverPolicy'])$(key).value=s[key];
  $('hoverHint').textContent={
    overlap:'「カードをホバー中」で重なりを確認できます。位置は調整しません。',
    new:'ホバー開始後に出る組だけが紫の範囲を避けます。先に出ていた組にはホバーが重なります。',
    move:'ホバー開始時や立ち絵の変化で重なった組を移動します。ホバー終了後も移動先に残ります。',
    hide:'「絶頂中も次のカードをホバー」で確認できます。初回の点滅開始で吹き出しだけ閉じ、カードの拡大は続けます。'
  }[s.hoverPolicy];
  sliders('look',[['scale','大きさ',30,100,1,'%'],['transparent','背景の透明度',0,100,1,'%']]);
  sliders('lifetime',s.life==='seconds'?[['hold','表示時間',300,8000,100,'ms']]:s.life==='count'?[['keep','残す個数',1,12,1,'組']]:[]);
  $('forecastHint').hidden=s.movement!=='forecast';
  const travel=s.movement!=='common'||s.hoverPolicy==='move'?[['moveMs','移動時間',0,600,10,'ms']]:[];
  if(s.movement==='forecast')travel.push(['stillMs','移動の下限',0,1500,50,'ms']);
  sliders('travel',travel);
  sliders('joinControls',tuningFields.slice(0,6));
  sliders('times',tuningFields.slice(6,11));
  sliders('quality',tuningFields.slice(11));
  $('split').value=s.split?'split':'whole';
  $('horizontalBody').value=s.horizontalBody;
  showBodyControls();
  sliders('overflow',['Left','Right','Top','Bottom'].map((key,i)=>['spill'+key,'左右上下'[i]+'へ',0,90,1,'px']));
  sliders('bodyGuardSliders',[['bodyGuard','通常時',0,100,1,'%'],['batchBodyGuard','一括処理時',0,100,1,'%']]);
  sliders('area',[['face','顔の半径',0,135,1,'px'],['faceUp','中心を上へ',0,110,1,'px'],['log','ログ重なり上限',0,70,1,'%'],
    ['left','左端 X',0,120,1,'px'],['right','右端 X',185,500,1,'px'],
    ['top','上端 Y',96,220,1,'px'],['bottom','下端 Y',305,720,1,'px']]);
}
for(const key of [...placementCheckboxes,'life','movement','hoverPolicy','horizontalBody'])$(key).onchange=()=>{
  const el=$(key);
  updateSetting(key,el.type==='checkbox'?el.checked:el.value);
  edit();
};
$('split').onchange=()=>updateSetting('split',$('split').value==='split');
if(!__STUDIO__)$('copy').onclick=()=>{
  const target=active===3?4:3;
  settings[target]={...settings[active],name:variants[target].name};
  save();
  $('other').value=target;compare();
};
$('limits').ontoggle=()=>{
  if($('limits').open){$('guides').checked=true;drawAt(time)}
};
function choose(index){
  const previous=active;
  active=index;
  if(settings[active].type==='auto'){lastAuto=active;save()}
  if($('other').value===String(index))$('other').value=previous;
  for(const button of $('tabs').querySelectorAll('button'))button.classList.toggle('active',+button.value===active);
  [...$('other').options].forEach(option=>option.disabled=option.value===String(active));
  edit();compare();
}
function compare(){
  const dual=$('other').value!=='';
  panels[1].hidden=!dual;$('frames').classList.toggle('dual',dual);
  refreshNames();
  rebuildCues();
}
if(__STUDIO__)option('other','本体と並べて比較',1);
else for(const i of [3,4,0,1,2]){
  const name=variantName(settings[i]);
  if(i===0){
    const label=document.createElement('span');label.className='divider';label.textContent='レガシー';$('tabs').append(label);
  }
  const button=document.createElement('button');
  const title=i<3?'ABC'[i]+'　'+name:name;
  button.value=i;
  if(i<3)button.className='legacy';
  button.textContent=title;button.onclick=()=>choose(i);$('tabs').append(button);
  option('other',title,i);
}
const title=(step,i)=>step.priority==='fatal'?'HP0直前':step.priority==='silent'?'HP0後・無言':
  step.holdPulse||step.r.holdApproach?step.f.outcome:
  step.use?'自慰 '+step.use+'枚目':(step.peakNo??i)<2?step.f.event:step.r.flash===0?'一括処理':(step.peakNo??i)+'回目・点滅'+step.r.flash+'回';
function drawAt(t){
  if(!ready||!track||loading||!portraits.length)return;
  time=Math.max(0,Math.min(track.total,t));
  $('scrub').value=time;$('time').textContent=seconds(time)+' / '+seconds(track.total);
  const current=track.events.findLastIndex(e=>e.start<=time);
  const hover=track.hovers?.find(h=>time>=h.start&&time<h.end);
  if(current<0&&shown!==current){
    shown=current;
    $('phase').textContent='1枚目をホバー';
    $('frameName').textContent=styles[hover.line.bubble];
    $('quote').textContent=hover.line.text;
    for(const id of ['list','rail'])for(const el of $(id).children)el.classList.remove('on');
    $('list').scrollLeft=0;
  }
  if(current!==shown){
    shown=current;
    const step=track.events[current];
    $('phase').textContent=title(step,current)+(step.priority?'　専用枠':'　強さ '+step.f.level);
    $('frameName').textContent=styles[step.card.bubble]+'　'+names[step.card.cry];
    $('quote').textContent=step.r.text;
    for(const id of ['list','rail'])[...$(id).children].forEach((el,i)=>el.classList.toggle('on',i===current));
    const list=$('list'),el=list.children[current];
    if(el.offsetLeft-list.offsetLeft<list.scrollLeft||el.offsetLeft-list.offsetLeft+el.offsetWidth>list.scrollLeft+list.clientWidth)
      list.scrollLeft=el.offsetLeft-list.offsetLeft-12;
  }
  const pose=portraits.findLast(p=>p.at<=time);
  const name=pose.id.replace('Succubus_','');
  if($('poseName').textContent!==name){
    $('poseName').textContent=name;
    for(const [i,b] of [...$('poses').children].entries())b.classList.toggle('current',portraits[i]===pose);
  }
  const fx=motion(Math.max(0,time-(track.hitAt??0)));
  const gain=paintStage(ctx,time,track,portraits,options.mode,options.rank,fx);
  const view={track,gain,level:+$('hoverLevel').value,logActive:$('logActive').checked};
  const notes=[];
  let warn=false;
  function render(index,i){
    const stats=draw[index](scene,cues[i],settings[i],time,$('vertical').checked,$('guides').checked,portraits,view);
    if(settings[i].type==='auto'){
      notes.push(variantName(settings[i])+'　前 '+stats.front+'・背面 '+stats.back+'・全編の移動 '+stats.moves+'回'+(stats.missing?'・未配置 '+stats.missing:''));
      if(stats.missing)warn=true;
    }
  }
  render(0,active);
  if(!panels[1].hidden)render(1,+$('other').value);
  const status=$('placement');
  status.hidden=!notes.length;
  status.classList.toggle('warn',warn);
  const message=name+'　／　'+notes.join('　／　')+(warn?'　サイズを下げるか表示範囲を広げてください。':'');
  if(status.textContent!==message)status.textContent=message;
}
function syncAudio(){
  audio.pause();audioStarted=false;
  const local=time-(track?.hitAt??0);
  if(!playing||!cut||!$('sound').checked||local<0||local>=cut.end-cut.start)return;
  audioStarted=true;
  if(audio.dataset.name!==cut.name){
    audio.dataset.name=cut.name;
    audio.src='../../assets/voice/'+encodeURIComponent(cut.name);
  }
  audio.volume=+$('volume').value/100;audio.playbackRate=speed();
  audio.currentTime=(cut.start+local)/1000;
  audio.play().catch(e=>{if(e.name!=='AbortError')err('音声を再生できません。assets/voice のファイルを確認してください。')});
}
let resumePending=false;
function play(value){
  if(!ready)return;
  if(loading){resumePending=value;return}
  if(!track&&value)return;
  cancelAnimationFrame(raf);
  if(value&&(previewStill||time>=track.total)){previewStill=false;drawAt(0)}
  playing=value;last=performance.now();
  $('play').textContent=value?'Ⅱ 停止':'▶ 再生';
  syncAudio();
  if(value)raf=requestAnimationFrame(tick);
}
function tick(now){
  const t=time+Math.max(0,now-last)*speed();last=now;
  const local=t-(track.hitAt??0);
  if(cut&&$('sound').checked&&!audioStarted&&local>=0&&local<cut.end-cut.start)syncAudio();
  if(cut&&!audio.paused){
    if(local>=cut.end-cut.start)audio.pause();
    else if(!audio.seeking&&Math.abs(audio.currentTime*1000-cut.start-local)>110)audio.currentTime=(cut.start+local)/1000;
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
async function rebuild(reset=true){
  if(!ready)return;
  const resume=loading?resumePending:playing;
  loading=0;
  play(false);err('');
  const mode=$('mode').value,solo=['below','holdBelow'].includes(mode);
  const peak=mode==='peak'||mode==='stored';
  $('prime').disabled=!mode.startsWith('hold');
  $('count').disabled=!peak;
  $('defeat').disabled=!peak;
  $('voice').disabled=!peak;
  for(const o of $('rank').options)o.disabled=solo&&+o.value>4;
  if(solo&&+$('rank').value>4)$('rank').value=4;
  const states=[$('state').value,$('gag').checked?'Gagged':'',mode==='stored'?'我慢値あり':'',
    $('prime').checked&&!$('prime').disabled?'素数':''].filter(Boolean);
  const usingCards=$('cardRun').checked;
  const keepHover=usingCards&&peak&&$('keepHover').checked;
  if(keepHover&&!states.includes('Aroused'))states.push('Aroused');
  $('cardHint').hidden=!usingCards;
  $('source').disabled=usingCards;
  options={seed,mode,states,keepHover,source:usingCards?'カード':$('source').value,rank:+$('rank').value,count:+$('count').value};
  if(peak&&$('defeat').checked)options.defeatSilence=__SILENT__;
  cut=peak&&$('voice').value!==''?voices[+$('voice').value]:null;
  $('sound').disabled=!cut;
  $('cut').textContent=cut?'開始 '+seconds(cut.start)+'　主区間まで '+seconds(cut.climax.start-cut.start)+'　長さ '+seconds(cut.end-cut.start):'音声なし';
  const steps=sample(rows,options);
  if(!steps.length){err('現在の組み合わせには候補がありません。');return}
  track=timeline(steps,cut,EP_HEART_EFFECT.travelDuration,$('fast').checked);
  $('batch').disabled=!peak;
  motion=sceneMotion(track,cut);
  if(usingCards){
    const key=JSON.stringify([$('state').value,$('gag').checked,mode==='stored']);
    track=cardRun(track,rows,options,hoverPools[key]);
    $('cardHint').textContent=keepHover
      ?'EP・下限ともに '+track.reserve+' / 10 から、1枚目で快感値 +'+track.gain+'。2枚目は最後までホバーします。増加量は回数に合わせた比較用の値で、台詞には選択中のランクを使います。'
      :regularCardHint;
  }
  defeatPlayback(track,REACTION_UI);
  if($('trial').value)for(const step of track.events)if(!step.priority)step.card.bubble=$('trial').value;
  const request=loading=++revision;
  resumePending=resume;
  try{
    const result=await preparePortraits(track,options,$('portrait').value);
    if(request!==loading)return;
    portraits=result;
  }catch(e){
    if(request!==loading)return;
    loading=0;track=null;err('立ち絵を読み込めません。'+e.message);return;
  }
  loading=0;
  shown=-2;
  $('list').replaceChildren();$('rail').replaceChildren();$('poses').replaceChildren();
  $('poseName').textContent='';
  if(portraits.length>1)for(const pose of portraits){
    const button=document.createElement('button');
    const tag=pose.id.replace('Succubus_prologue_','').replace(/_\d+$/,'');
    const caption={idle:'通常',Aftershocks:'余韻',Aftershocksgte3:'余韻 3以上',Aftershocksgte6:'余韻 6以上'}[tag]??tag;
    button.textContent=seconds(pose.at)+'　'+caption;
    button.title='この立ち絵への切り替わり直前から再生';
    button.onclick=()=>{seek(Math.max(0,pose.at-450));play(true)};
    $('poses').append(button);
  }
  track.events.forEach((step,i)=>{
    const item=document.createElement('button'),head=document.createElement('small'),sub=document.createElement('strong');
    head.textContent=seconds(step.start)+'　'+title(step,i);
    sub.textContent=styles[step.card.bubble]+' ・ '+names[step.card.cry];
    item.append(head,sub,step.r.text);
    const mark=document.createElement('button');
    mark.textContent=step.holdPulse?'我慢':step.use?step.use+'枚':(step.peakNo??i)===0?'被快感':(step.peakNo??i)===1?'初回':step.peakNo??i;
    mark.title=head.textContent;
    item.onclick=()=>{
      play(false);
      if(step.priority){
        const fixed=step.priority==='fatal'?track.fixed[0]:track.fixed[1];
        seek(fixed.start+REACTION_UI.thoughtLeadMs+350);
        return;
      }
      const nextHover=step.use&&track.hovers[step.use];
      seek(nextHover?Math.min(nextHover.start+620,track.events[i+1].start-1):
        step.start+Math.min(400,((track.events[i+1]?.start??track.total)-step.start)*.65));
    };
    mark.onclick=()=>seek(step.start);
    $('list').append(item);$('rail').append(mark);
  });
  if(reset){previewStill=!resumePending;time=resumePending?0:550}
  rebuildCues();if(resumePending)play(true);
}
$('play').onclick=()=>play(!playing);
$('restart').onclick=()=>{seek(0);play(true)};
$('reroll').onclick=async()=>{seed++;await rebuild();if(track&&!loading)play(true)};
$('batch').onclick=async()=>{
  if(!ready||loading)return;
  if(+$('count').value<19){$('count').value=19;await rebuild()}
  const first=track?.events.find(e=>e.f.flash===0);
  if(first&&!loading){seek(Math.max(0,first.start-500));play(true)}
};
$('reset').onclick=()=>{
  if(__STUDIO__){
    if(!confirm('編集中の配置と表示設定をすべて本体の値に戻しますか？'))return;
    settings[active]={...structuredClone(settings[1]),name:'編集中'};
  }else settings[active]={...variants[active]};
  if(settings[active].type==='auto')save();
  edit();rebuildCues();
};
$('skip').onclick=()=>{if(!ready||!track||loading)return;const next=track.events.find(s=>s.start>time+1);seek(next?next.start+(playing?0:next.f.flash===0?80:260):track.total)};
for(const figure of panels)figure.onclick=$('skip').onclick;
$('sync').onchange=()=>updateSetting('after',$('sync').value==='end');
$('other').onchange=compare;
$('scrub').oninput=()=>{play(false);seek(+$('scrub').value)};
$('sound').onchange=syncAudio;
$('volume').oninput=()=>audio.volume=+$('volume').value/100;
$('speed').onchange=()=>audio.playbackRate=speed();
for(const id of ['source','count','state','rank','voice','gag','prime','fast','defeat'])$(id).onchange=()=>rebuild();
$('mode').onchange=()=>{
  delete $('mode').dataset.previous;
  if(!['peak','stored'].includes($('mode').value))$('keepHover').checked=false;
  rebuild();
};
$('trial').onchange=()=>rebuild(false);
async function changeCardRun(){
  const enabled=$('cardRun').checked;
  if(enabled){$('source').dataset.previous??=$('source').value;$('source').value='カード'}
  else{
    $('source').value=$('source').dataset.previous??'敵行動';
    delete $('source').dataset.previous;
    $('keepHover').checked=false;
  }
  const mode=$('mode');
  if($('keepHover').checked&&!['peak','stored'].includes(mode.value)){
    mode.dataset.previous=mode.value;
    mode.value='peak';
  }else if(!$('keepHover').checked&&mode.dataset.previous){
    mode.value=mode.dataset.previous;
    delete mode.dataset.previous;
  }
  await rebuild();
  if(enabled&&ready&&!loading&&track){seek(0);play(true)}
}
$('cardRun').onchange=changeCardRun;
$('keepHover').onchange=()=>{
  if($('keepHover').checked)$('cardRun').checked=true;
  return changeCardRun();
};
$('vertical').onchange=()=>{showBodyControls();drawAt(time)};
for(const id of ['guides','logActive','hoverLevel'])$(id).onchange=()=>drawAt(time);
$('portrait').onchange=()=>rebuild(false);
window.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();play(!playing)}
  if(e.key==='Control'&&!ctrl){ctrl=true;audio.playbackRate=speed()}
});
window.addEventListener('keyup',e=>{if(e.key==='Control'){ctrl=false;audio.playbackRate=speed()}});
window.addEventListener('blur',()=>{ctrl=false;play(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
async function init(){
  await loadStage();
  if(__STUDIO__){edit();compare()}else choose(initial);
  ready=true;await rebuild();
}
init().catch(e=>{err('読み込みに失敗しました。'+e.message);console.error(e)});
