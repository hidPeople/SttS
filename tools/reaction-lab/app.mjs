import {player,candidates,selectOutcome} from './simulation.mjs';
import {studioRules,outputChanged,stateList,roles,choicesOf,choiceLabel,contradictoryFields,gamePatch,importPatch,conditionTitle,ruleName,upgradeNames,withPlanD,ruleMatches,
  restrictionLabels,restrictionValue,desireLevels,chainLevels,lotteryIndices} from './rules.mjs';
import {actingLabel,sequence,breakdown,sourceGroup,paletteOrder,registeredFeatures,ruleExamples,ruleTotals,contourReport} from './study.mjs';
import {features,fields,bands,preset,classify,assignLevel,loadPlans,operations,resolveLevel,peakLabels,placementLevel,strength,peakStrength,conditionLabel,conditionGroups} from './rules.mjs';
import {reactionStyles as styles,cryNames} from '../data-editor/public/reaction-labels.js';
import {REACTION_UI as ui,REACTION_SHAPES as shapes} from '../../src/data/reactions.ts';
import {reactionLine} from '../../src/models/reactionLayout.ts';
import {reactionLayers,reactionPainter} from '../../src/ui/reactionArt.ts';
const previous=r=>r.fixed?cry[r.fixed.cry]+' ・ '+styles[r.fixed.bubble]:r.review?cry[r.review]:'未評価';
const special=__SPECIAL__,data=__ROWS__, cry={normal:'通常',...cryNames}, key='stts-reaction-lab-v3';
const registrations=data.map(r=>registeredFeatures(r));
const countCache=new Map();
function globalTotals(tab){
  const p=plan(),signature=JSON.stringify([p[tab],tab==='style'&&[p.ep,p.peak]]);
  if(countCache.get(tab)?.signature!==signature)
    countCache.set(tab,{signature,totals:tab==='contour'?contourReport(p,registrations):ruleTotals(p,tab,registrations)});
  return countCache.get(tab).totals;
}
const $=id=>document.getElementById(id);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const opts=(items,value)=>Object.entries(items).map(([id,name])=>'<option value="'+esc(id)+'" '+(id==value?'selected':'')+'>'+esc(name)+'</option>').join('');
const named=items=>Object.fromEntries(items.map(i=>[i,i]));
const chip=(v,k='contour')=>'<span class="chip '+(k==='style'||v==='normal'?'normal':cry[v].startsWith('ふ')?'soft':'')+'">'+(k==='style'?styles[v]:cry[v])+'</span>';
const btn=(act,t,attrs='')=>'<button data-act="'+act+'" '+attrs+'>'+t+'</button>';
const plan=()=>state.plans[state.index], base=()=>state.plans[state.other];
let overview=false,category='HP0直前';
const isSpecial=()=>tab==='special';
const simulation=()=>player(outcome()==='release'?
  [...stateList(state.scene).filter(x=>x!=='快楽渇望'),'連続絶頂']:state.scene,state.origin);
const scene=()=>overview||isSpecial()?[]:simulation().states;
const rankForView=()=>overview?state.reviewBand:state.triggerBand;
const silent=()=>!overview&&!isSpecial()&&simulation().silent;
const currentSource=()=>state.origin??'敵行動';
const outcome=()=>state.outcome??'both';
function syncSimulation(){
  $('triggerBand').value=rankForView()??'';
  const p=simulation(),chosen=stateList(state.scene);
  const specific=['fatal','release'].includes(outcome());
  $('origin').value=currentSource();
  $('outcome').value=outcome()==='peak'?(p.armed?'hold':p.stored?'heldPeak':'peak'):
    outcome()==='below'?(p.armed?'holdBelow':'plainBelow'):outcome();
  $('simBar').hidden=isSpecial()||overview;$('scope').hidden=isSpecial();
  $('scope').textContent=overview?'状態を指定して候補に戻る':'全台詞を見る';
  $('scene').textContent='状態　'+(p.states.map(v=>choiceLabel('scenario',v)).join(' ＋ ')||'指定なし')+' ▾';
  $('scene').title=p.states.map(x=>conditionLabel('scenario',x)).join(' ＋ ')||'状態を複数選択';
  $('role').textContent=overview?'全台詞の登録条件':p.silent?'無言':specific?'専用分岐':'優先　'+roles[p.role];
  $('effective').textContent='有効な状態　'+(p.states.map(v=>choiceLabel('scenario',v)).join(' ・ ')||'なし')+
    (outcome()==='release'?'　連続絶頂の付与で快楽渇望が消えた直後です。':'')+
    (p.states.includes('Breathless')?'　Breathless中はAroused無効':'');
  for(const el of $('states').querySelectorAll('input'))el.checked=chosen.includes(el.value);
  $('sequence').disabled=!ready||isSpecial()||p.silent||specific||outcome()==='below';
  $('sequence').hidden=isSpecial()||overview;
  $('triggerBand').closest('.peakRank').hidden=isSpecial()||(!overview&&(p.silent||outcome()==='fatal'));
  $('event').hidden=isSpecial()||!overview&&specific;
  if(!__STUDIO__){
  $('filter').hidden=$('old').hidden=isSpecial();
  $('reference').textContent=isSpecial()?'本体の設定':'前回の輪郭';
  }
}
function simulate(){
  overview=false;clearFilters();$('try').value='';changed();
}
$('states').innerHTML=fields.scenario[1].slice(1).map(v=>'<label><input type="checkbox" value="'+esc(v)+'">'+esc(conditionLabel('scenario',v))+'</label>').join('');
$('states').onchange=({target})=>{
  before();
  const checked=[...$('states').querySelectorAll('input:checked')];
  const exclusive=target.checked&&[desireLevels,chainLevels].find(group=>group.includes(target.value));
  state.scene=checked.map(el=>el.value).filter(v=>!exclusive||v===target.value||!exclusive.includes(v));
  simulate();
};
$('resetScene').onclick=()=>{before();state.scene=[];simulate()};
function changeOutcome(value){
  before();Object.assign(state,selectOutcome(state.scene,value));
  simulate();
}
$('origin').onchange=()=>{before();state.origin=$('origin').value;simulate()};
$('outcome').onchange=()=>changeOutcome($('outcome').value);
$('scope').onclick=()=>{overview=!overview;clearFilters();$('try').value='';recalc();editor()};
const defaultState=()=>({autoRuleNames:true,plans:[preset(),preset(1),preset(2)],index:0,other:1,scene:'追加なし'});
let state,undo=[],editTarget=null,expanded=null,drag=null,pin=null,catalogExample=null;
let tab='contour',paletteMode='use',rankKey='ep',selected=0,vertical=true,results=[],visible=[],saveTimer;
const rerolls=new Map();
const host=__STUDIO__?window.frameElement.reactionStudio:null;
if(__STUDIO__){
  state=studioRules(host,special);
  host.connect(()=>gamePatch(plan(),special));
}else{
  state=withPlanD(defaultState());
  try{
  const saved=JSON.parse(localStorage.getItem(key)??localStorage.getItem('stts-reaction-lab-v2')??localStorage.getItem('stts-reaction-lab-v1'));
  const loaded=loadPlans(saved,styles,cry);
  if(loaded){
    const upgraded=upgradeNames(loaded);
    state=withPlanD(upgraded);
    if(state===upgraded)tab='palette';
    if(upgraded!==loaded)undo.push(JSON.stringify(withPlanD({...loaded,autoRuleNames:true})));
    if(state!==loaded)save();
  }
  }catch{}
}
function before(){
  undo.push(JSON.stringify(state));if(undo.length>40)undo.shift();$('undo').disabled=false;
}
function save(){
  clearTimeout(saveTimer);
  if(__STUDIO__)host.changed();
  else try{localStorage.setItem(key,JSON.stringify(state));$('saved').textContent='自動保存済み'}
  catch{$('saved').textContent='保存不可・書き出し推奨'}
}
function changed(redraw=true){
  if(__STUDIO__)host.changed();
  else{
    $('saved').textContent='保存中';clearTimeout(saveTimer);saveTimer=setTimeout(save,240);
  }
  recalc();if(redraw&&!isSpecial())editor();else mark();
}
window.addEventListener('pagehide',save);
function syncPlans(){
  $('triggerBand').value=state.triggerBand??'';
  $('undo').disabled=!undo.length;
  if(__STUDIO__)return;
  $('reset').textContent=plan().kind===3?'輪郭を初期化':'この案を初期化';
  const names=state.plans.map((p,i)=>p.name||'案 '+(i+1));
  $('plan').innerHTML=opts(names,state.index);
  $('other').innerHTML=opts(Object.fromEntries(names.map((n,i)=>[i,n]).filter(([i])=>i!==state.index)),state.other);
  $('name').value=plan().name;$('remove').disabled=names.length<3;
}
function fresh(){
  expanded=pin=editTarget=null;syncPlans();changed();
}

$('triggerBand').innerHTML='<option value="">指定なし</option>'+bands.slice(1).map((label,i)=>
  '<option value="'+(i+1)+'">'+(i+1)+'　'+label+'</option>').join('');
$('triggerBand').onchange=()=>{
  before();state[overview?'reviewBand':'triggerBand']=+$('triggerBand').value||null;
  if(pin?.tab)pin=null;
  if(pin?.group==='peak')pin=null;
  changed();
};

$('undo').onclick=()=>{if(undo.length){state=JSON.parse(undo.pop());fresh()}};
if(__STUDIO__){
  $('reset').onclick=()=>{
    if(!confirm('枠・強さ・輪郭・専用枠をすべて本体のルールに戻しますか？'))return;
    before();state.plans[state.index]={...structuredClone(base()),name:'編集中'};fresh();
  };
}else{
$('plan').onchange=()=>{
  if(+$('plan').value===state.other)state.other=state.index;
  state.index=+$('plan').value;fresh();
};
$('other').onchange=()=>{state.other=+$('other').value;changed(false)};
$('clone').onclick=()=>{
  before();const copy=structuredClone(plan());copy.name=(copy.name+' のコピー').slice(0,32);
  state.other=state.index;state.index=state.plans.push(copy)-1;fresh();$('name').select();
};
$('name').onfocus=()=>{editTarget=null};
$('name').oninput=e=>{
  if(editTarget!==e.target)before();editTarget=e.target;plan().name=e.target.value;
  $('plan').selectedOptions[0].textContent=plan().name;changed(false);
};
$('remove').onclick=()=>{
  if(state.plans.length<=2||!confirm('編集中の案を削除しますか？'))return;
  before();state.plans.splice(state.index,1);state.index=0;state.other=1;fresh();
};
$('reset').onclick=()=>{
  if(plan().kind===3){
    if(!confirm('輪郭の条件だけをDの初期設定に戻しますか？　枠と強さはそのまま残ります。'))return;
    before();plan().contour=preset(3).contour;fresh();return;
  }
  if(!confirm('編集中の案の採用枠・強さ・条件を、元の初期案に戻しますか？'))return;
  before();state.plans[state.index]={...preset(plan().kind),name:plan().name};fresh();
};
}
function download(name,value,mime){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type:mime}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
if(!__STUDIO__){
$('patch').onclick=()=>{
  try{download('吹き出し本体用.json',JSON.stringify(gamePatch(plan(),special),null,2),'application/json')}
  catch(error){alert(error.message)}
};
$('download').onclick=()=>download('吹き出し比較設定.json',JSON.stringify(state,null,2),'application/json');
$('upload').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  try{let raw=JSON.parse(await e.target.files[0].text());
    if(raw.format==='stts-reaction-rules')raw=importPatch(raw,state,special);
    const s=loadPlans(raw,styles,cry);if(!s)throw Error();
    before();state=withPlanD(upgradeNames(s));fresh();
  }catch{alert('設定を読み込めませんでした。このページから書き出した JSON を選択してください。')}
  e.target.value='';
};
}
$('help').onclick=()=>document.querySelector('dialog').showModal();
$('csv').onclick=()=>{
  const csv=[['現行行','場面','条件','日本語',...(__STUDIO__?[]:['レビュー輪郭']),plan().name,'枠','判定ルール',base().name,'比較枠','シミュレーション状態','絶頂の元の被快感','点滅基準','共通強さ'],
    ...visible.map(({r,f,a,b})=>[r.row,r.event,summary(r,f),r.text,...(__STUDIO__?[]:[previous(r)]),cry[a.cry],styles[a.bubble]??'なし',
      a.fixed?'専用枠':ruleName(plan().contour[a.contour])??'通常',cry[b.cry],styles[b.bubble]??'なし',scene(),f.triggerBand??'',f.base??'',f.level])];
  saveCsv('吹き出し比較.csv',csv);
};
function saveCsv(filename,csv){
  download(filename,'\uFEFF'+csv.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
}
new ResizeObserver(()=>document.documentElement.style.setProperty('--header',document.querySelector('header').offsetHeight+'px')).observe(document.querySelector('header'));

// Reuse the game's painter, aspect ratio, line wrapping and random seed across the examples.
// Each visible painter retains its own body and text layers between animation frames.
const layers=Array.from({length:4},()=>reactionLayers()),images=[],paper=new Image(),thumbs={};
let frame,drawId='',ready=false;
paper.src='../../assets/ui/menu-paper.webp';
function painter(canvas,bubble,raw,shape,vert,slot,link,variant){
  const small=slot===3;
  const {speech,text}=reactionLine(bubble,raw),kind=shape==='normal'?undefined:shape;
  const ctx=canvas.getContext('2d'),ratio=small?1:2;
  // Keep the comparison centred, with extra travel for airborne drops below long columns.
  canvas.width=(small?368:480)*ratio;canvas.height=(small?224:vert?500:426)*ratio;
  ctx.scale(ratio,ratio);
  const settings=shapes[bubble]?.[kind?'cry':speech?'speech':'thought'];
  const seed=small?41:variant??rerolls.get(selected)?.seed??41;
  const art=reactionPainter(ctx,images,bubble,speech,text,ui.fontSize,ui.thoughtLeadMs,317,layers[slot],settings,undefined,ui,seed,{vertical:vert,cry:kind,link:link?reactionLine(bubble,link).text:undefined});
  const {x,y}=art.geometry;
  return {art,paint(t,exit=0){
    ctx.save();ctx.clearRect(0,0,canvas.width/ratio,canvas.height/ratio);ctx.translate(canvas.width/ratio/2-x,canvas.height/ratio/2-y-(vert&&!small?12:0));
    if(t>=art.wait)art.draw(t,exit);ctx.restore();
  }};
}
const samples=[['台詞','「あのね」','normal'],['思考','（……）','normal'],['叫び','「あっ！」','sharp'],['ふにゃ','「はぁ…」','loose']];
const thumb=(id,i=0)=>'<span class="mini" data-thumb="'+id+i+'">準備中</span>';
function mountThumbs(){
  // Keep the game canvases intact. file:// textures can prevent canvas pixel export.
  for(const el of $('editor').querySelectorAll('[data-thumb]')){
    const c=thumbs[el.dataset.thumb];
    if(c&&el.firstChild!==c)el.replaceChildren(c);
  }
}
async function setup(){
  await Promise.allSettled([document.fonts.load('bold 20px KeiJi'),paper.decode().then(()=>images.push(paper))]);
  ready=true;syncSimulation();show(true);
  for(const id of Object.keys(styles)){
    for(const [i,[label,raw,shape]] of samples.entries()){
      const c=document.createElement('canvas');
      try{
        const p=painter(c,id,raw,shape,false,3);
        p.paint(p.art.duration);
        thumbs[id+i]=c;
      }catch(error){
        console.error(styles[id],label,error);
        thumbs[id+i]=document.createTextNode('描画エラー');
      }
    }
    mountThumbs();
    await new Promise(requestAnimationFrame);
  }
}
const nameOf=b=>styles[b]??'未配置';
function show(force=false,play=false){
  if(playing)stopSequence(false);
  const item=visible.find(o=>o.r.id===selected);
  if(!item)return;
  const {r,a,b,f}=item,tryOn=$('try').value;
  const cards=[[plan().name,a.bubble,a.cry],[base().name,b.bubble,b.cry]];
  if(!__STUDIO__)cards.unshift(r.fixed?['本体の設定',r.fixed.bubble,r.fixed.cry]:[r.review?'前回の輪郭':'未評価・標準見本',a.bubble,r.review??'normal']);
  const id=JSON.stringify([r.id,tryOn,vertical,rerolls.get(r.id)?.seed,cards]);
  if(!force&&drawId===id)return;
  drawId=id;cancelAnimationFrame(frame);
  $('stages').innerHTML=cards.map(([label,style,shape],i)=>'<div class="stage"><small>'+(__STUDIO__?'':i===1?'編集中　':i===2?'比較　':'')+esc(label)+'</small><canvas></canvas><b>'+cry[shape]+'</b><small>'+(tryOn?'試着　':'')+nameOf(tryOn||style)+'</small></div>').join('');
  if(!ready)return;
  const paints=cards.map(([,style,shape],i)=>{
    const canvas=$('stages').children[i].querySelector('canvas');
    if(tryOn||style)return painter(canvas,tryOn||style,r.text,shape,vertical,i);
    canvas.width=444;canvas.height=426;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#ffca8c';ctx.textAlign='center';ctx.font='24px sans-serif';
    ctx.fillText('強さ '+f.level+' に枠がありません',222,213);
    return null;
  });
  const start=performance.now();
  function draw(){
    const elapsed=performance.now()-start;let again=false;
    for(const p of paints)if(p){const t=play?Math.min(p.art.duration,elapsed):p.art.duration;p.paint(t);again||=t<p.art.duration}
    if(again)frame=requestAnimationFrame(draw);
  }
  draw();
}
let playing=false;
function stopSequence(restore=true){
  if(!playing)return;
  playing=false;cancelAnimationFrame(frame);drawId='';
  $('sequence').textContent='▶ 一連再生';$('sequence').setAttribute('aria-pressed','false');
  $('flow').hidden=true;$('detail').hidden=false;
  if(restore)show(true);
}
function startSequence(){
  const rank=state.triggerBand??5,gag=simulation().states.includes('Gagged'),trial=$('try').value;
  const steps=sequence(data,[plan(),base()],rank,simulation().states,gag,trial,Math.random,$('origin').value,2,outcome()==='below',!__STUDIO__);
  if(!steps.length)return;
  const labels=__STUDIO__?[plan().name,base().name]:['前回の輪郭','編集中　'+plan().name,'比較　'+base().name];
  cancelAnimationFrame(frame);playing=true;
  $('sequence').setAttribute('aria-pressed','true');$('sequence').textContent='■ 停止';
  $('detail').hidden=true;$('flow').hidden=false;
  $('stages').innerHTML=labels.map(label=>'<div class="stage"><small>'+esc(label)+'</small><canvas></canvas><b></b><small></small></div>').join('');
  const tracks=[];
  let current=-1,origin=performance.now();
  function advance(i){
    const {r,f,cards,seed}=steps[i];
    $('flow').innerHTML='<b>'+ (i+1)+' / '+steps.length+'　'+summary(r,f)+'　強さ '+f.level+'</b>　'+
      '<small>元の被快感 '+rank+(state.triggerBand?'':'（仮）')+(trial?' ・ 試着中':'')+'</small><strong>'+esc(r.text)+'</strong>'+
      '<progress max="'+steps.length+'"></progress>';
    cards.forEach((card,col)=>{
      const el=$('stages').children[col];
      if(!__STUDIO__&&!col)el.firstElementChild.textContent=r.review?'前回の輪郭':'未評価・標準見本';
      if(!card.continuation){
        const canvas=el.querySelector('canvas');
        const paint=card.bubble?painter(canvas,card.bubble,r.text,card.cry,vertical,col,card.link,seed):null;
        if(!paint)canvas.width=444;
        tracks[col]=paint;
        el.querySelector('b').textContent=cry[card.cry];
      }
      el.lastElementChild.textContent=nameOf(card.bubble)+(card.continuation?' ・ 連結中':card.link?' ・ 次と連結':'');
    });
  }
  function tick(now){
    if(!playing)return;
    const t=now-origin;
    // Process crossed boundaries in order, even when resuming a background tab.
    while(current+1<steps.length&&t>=steps[current+1].at)advance(++current);
    const step=steps[current],age=t-step.at;
    if(age>=step.duration)return stopSequence();
    $('flow').querySelector('progress').value=current+age/step.duration;
    step.cards.forEach((card,col)=>{
      const p=tracks[col];if(!p)return;
      // reactionPainter starts its second text 445ms after the entrance lead.
      const join=ui.thoughtLeadMs+445;
      const elapsed=card.link?Math.min(age,join-1):card.continuation?join+age:age;
      p.paint(Math.min(p.art.duration,elapsed),card.link?0:Math.max(0,age-step.duration+p.art.exitMs));
    });
    frame=requestAnimationFrame(tick);
  }
  tick(origin);
}
$('sequence').onclick=()=>playing?stopSequence():startSequence();

$('play').onclick=()=>show(true,true);
$('seed').onclick=()=>{
  pin?.redrawn?.add(selected);
  // Use one random draw for both plans to keep identical pools comparable.
  rerolls.set(selected,{draw:Math.random(),seed:(rerolls.get(selected)?.seed??41)+1});
  $('try').value='';
  recalc();
};
$('direction').onclick=()=>{vertical=!vertical;$('direction').textContent=vertical?'縦書き':'横書き';show(true)};
$('try').innerHTML=opts({'':'自動',...styles});$('try').onchange=()=>{show();mark()};
function summary(r,f){
  if(r.category)return [r.category,r.gag&&!r.requirement?'Gagged':'',f.mode,r.requirement||r.condition].filter(Boolean).join(' · ');
  return [r.state==='HP0直前'||r.state==='渇望解除'?'絶頂（回数不問）':r.event,actingLabel(r,f.conditions),r.band?bands[r.band]:r.flash===0?'一括':r.flash?'点滅'+r.flash+'回':'',f.mode,
    r.sharedMouth?'口の状態を問わない':r.gag?'Gagged':'',r.state==='一般'?'':r.state,f.limited==='なし'?'':restrictionLabels[f.limited],
    f.outcome&&!f.conditions.includes(f.outcome)?f.outcome+(r.bothOutcomes?'の例（未到達でも候補）':''):''].filter(Boolean).join(' · ');
}
$('filter').innerHTML=opts(__STUDIO__?{all:'すべて',diff:'本体と差あり',changed:'輪郭が変わる',style:'枠が変わる',equal:'同じ結果'}:{new:'未評価・追加分',edited:'改稿分',miss:'レビューと差あり',all:'すべて',same:'一致のみ',changed:'案同士で輪郭が違う',style:'案同士で枠が違う',better:'編集案だけ一致',worse:'比較案だけ一致'});
$('filter').value='all';
$('event').innerHTML=opts({'':'全場面',...named(fields.event[1])});
$('mode').innerHTML=opts({'':'台詞・思考',...named(fields.mode[1])});
$('old').innerHTML=opts({'':__STUDIO__?'本体の輪郭':'前回の輪郭',...cry});$('current').innerHTML=opts({'':'編集中の輪郭',...cry});
function compareLine(r,f,previewStyle){
  let draw=rerolls.get(r.id)?.draw;
  if(previewStyle!=null){
    const {pool}=classify(plan(),f);
    const i=pool.indexOf(plan().style[previewStyle].out);
    if(i>=0)draw=(i+.5)/pool.length;
  }
  return {r,f,a:classify(plan(),f,draw),b:classify(base(),f,draw)};
}
function recalc(){
  $('progression').innerHTML=peakLabels.map((name,i)=>{
    const base=strength('peak',i+1),level=peakStrength(base,rankForView());
    return '<span>'+name+' <b class="'+(level>base?'raised':'')+'">'+level+'</b></span>';
  }).join(' → ');
  syncSimulation();
  const active=scene();
  const rows=isSpecial()?special.filter(r=>!category||r.category===category):overview?data:
    candidates(data,simulation(),{rank:state.triggerBand,source:currentSource(),outcome:outcome()});
  results=rows.map((r,i)=>{
    const current=r.event==='連続絶頂'?active.filter(x=>x!=='我慢値あり'):active;
    const f=rows===data?(state.reviewBand?registeredFeatures(r,state.reviewBand):registrations[i]):features(r,current,state.triggerBand);
    return compareLine(r,f);
  });
  $('score').textContent=(isSpecial()?'専用枠 ':overview?'全台詞 ':'抽選候補 ')+results.length+'件';
  $('score').title=isSpecial()?'現在の分類の台詞数':overview?'台詞ごとの登録条件で判定した全定義':'状態と場面で抽選できる定義数。右下の検索・絞り込み前の件数です。';
  if(__STUDIO__){
    $('otherScore').textContent='本体と差あり '+results.filter(outputChanged).length+'件';
    $('sources').textContent='台詞 '+data.length+'件 ／ 専用枠 '+special.length+'件';
    $('editing').textContent=plan().name;
  }else{
    const reviewed=results.filter(o=>o.r.review);
    const score=k=>reviewed.filter(o=>o.r.review===o[k].cry).length;
  $('otherScore').textContent=isSpecial()?'変更 '+Object.keys(plan().special??{}).length+' / '+special.length+'件':
    reviewed.length?'レビュー一致　編集 '+score('a')+' ／ 比較 '+score('b')+'　対象 '+reviewed.length+'件':'';
  $('sources').textContent='本体の台詞 '+data.length+'件（前回レビュー '+data.filter(r=>r.review).length+'件）。枠指定あり '+special.length+'件にはHP0直前の台詞も含みます。';
  $('editing').textContent='編集中　'+(plan().name||'名称未設定');
  }
  $('planInfo').textContent='枠 '+plan().style.length+' 条件 ／ 輪郭 '+plan().contour.length+' 条件';
  $('activeHead').textContent=plan().name;$('otherHead').textContent=base().name;
  renderRows(false);
}
function usesLevel(f,a,k,i){
  return !f.fixed&&(f.event==='被快感')===(k==='ep')&&placementLevel(f)===i+1&&a.style<0;
}
function renderRows(reset=false){
  const q=$('query').value.toLowerCase().trim();
  const examples=pin?.tab||catalogExample?results.flatMap(entry=>{
    const {r,f}=entry;
    if(pin?.tab){
      const match=pin.single?(f.fixed?null:(f.registrations??[f]).find(x=>ruleMatches(x,plan().contour[pin.i]))):
        ruleExamples(plan(),pin.tab,f).get(pin.i);
      return match?[compareLine(r,match,pin.tab==='style'&&!pin.redrawn.has(r.id)?pin.i:null)]:[];
    }
    const match=catalogExample.id===r.id&&f.registrations?.[catalogExample.index];
    return [match?compareLine(r,match):entry];
  }):results;
  visible=examples.filter(({r,f,a,b})=>{
    const same=r.review===a.cry,sameB=r.review===b.cry;
    const filter=__STUDIO__?{all:true,diff:outputChanged({a,b}),equal:!outputChanged({a,b}),changed:a.cry!==b.cry,style:a.bubble!==b.bubble}:{new:!r.review,edited:r.revised,miss:r.review&&!same,same,all:true,changed:a.cry!==b.cry,style:a.bubble!==b.bubble,better:same&&!sameB,worse:!same&&sameB};
    if(!filter[$('filter').value]||$('event').value&&r.event!==$('event').value||$('mode').value&&f.mode!==$('mode').value
        ||$('old').value&&(__STUDIO__?b.cry:r.review)!==$('old').value||$('current').value&&a.cry!==$('current').value)return false;
    if(pin?.group&&!usesLevel(f,a,pin.group,pin.i))return false;
    return !q||[r.text,r.row,summary(r,f),nameOf(a.bubble),nameOf(b.bubble),ruleName(plan().contour[a.contour]),ruleName(plan().style[a.style])]
      .join(' ').toLowerCase().includes(q);
  });
  $('count').textContent=visible.length+'件'+(pin?'・'+(pin.group?groups[pin.group]+' 強さ':pin.tab==='style'?'枠':'輪郭')+' '+strength(pin.group,pin.i+1)+(pin.single?' 単独一致':''):'');
  $('rows').innerHTML=visible.map(({r,f,a,b})=>{
    const cell=p=>'<td class="'+(__STUDIO__?p===a&&outputChanged({a,b})?'diff':'':!r.review?'':p.cry===r.review?'same':'diff')+'">'+cry[p.cry]+'<small>'+nameOf(p.bubble)+'</small></td>';
    return '<tr data-id="'+r.id+'"><td><small>'+esc(summary(r,f))+'</small>'+esc(r.text)+'</td>'+(__STUDIO__?'':'<td>'+previous(r)+'</td>')+cell(a)+cell(b)+'</tr>';
  }).join('')||'<tr><td colspan="'+(__STUDIO__?3:4)+'">'+(silent()?'HP0・失神中は台詞を抽選しません。':'該当する台詞がありません。条件や絞り込みを確認してください。')+'</td></tr>';
  if(reset)$('scroll').scrollTop=0;
  if(!visible.some(o=>o.r.id===selected))selected=visible[0]?.r.id??0;
  selectLine(selected,false);
}
function selectLine(id,reveal=true){
  selected=id;
  const item=visible.find(o=>o.r.id===id);
  for(const key of ['play','seed','prev','next'])$(key).disabled=!item;
  if(!item){
    stopSequence(false);cancelAnimationFrame(frame);drawId='';
    const unreachable=!overview&&!isSpecial()&&simulation().armed&&outcome()==='below'&&state.triggerBand>=5;
    $('stages').innerHTML='<div class="empty">'+(silent()?'台詞なし':'該当なし')+'</div>';
    $('detail').innerHTML=silent()?'HP0後は最初の絶頂時だけ無言の思考を表示します。失神中の立ち絵も同じ無言反応です。 '+
      btn('jump','無言反応を見る','data-tab="special" data-index="'+special.find(r=>r.scope==='SILENT_REACTION').id+'"')+
      (scene().includes('失神')?'':btn('fatal','HP0直前に切り替える')):unreachable?'ランク5以上は必ず上限に達します。未発動の確認にはランク1～4を選んでください。':'絞り込みを解除するか、場面を変更してください。';
    mark();if(isSpecial())editor();return;
  }
  const {r,f,a}=item;
  const i=visible.findIndex(o=>o.r.id===id);
  $('prev').disabled=i<=0;$('next').disabled=i===visible.length-1;
  $('rows').querySelector('.selected')?.classList.remove('selected');
  const tr=$('rows').querySelector('[data-id="'+id+'"]');tr?.classList.add('selected');
  if(reveal&&tr){
    const box=$('scroll').getBoundingClientRect(),rect=tr.getBoundingClientRect();
    if(rect.top<box.top+38||rect.bottom>box.bottom)$('scroll').scrollTop+=rect.top-box.top-box.height/2;
  }
  const link=(k,label,otherwise)=>btn('jump',label+'　'+(a[k]<0?otherwise:esc(ruleName(plan()[k][a[k]]))),'data-tab="'+k+'" data-index="'+a[k]+'"');
  const group=f.event==='被快感'?'ep':'peak';
  const intensity=group==='ep'?'強さ '+f.level+' / 7':'被快感 '+(f.triggerBand??'指定なし')+'・点滅基準 '+f.base+' → 共通強さ '+f.level;
  if(r.fixed){
    const target=special.find(x=>x.fixed.key===r.fixed.key);
    $('detail').innerHTML='<strong>'+esc(r.text)+'</strong>'+esc(summary(r,f))+'　'+esc(target.file)+' L'+target.row+'　'+
      (isSpecial()?'左で枠と輪郭を変更できます。':btn('jump','この専用枠を編集','data-tab="special" data-index="'+target.id+'"'));
    if(isSpecial())editor();
    mark();show();return;
  }
  $('detail').innerHTML='<strong>'+esc(r.text)+'</strong><small>'+(i<0?'絞り込み外 ｜ ':'')+summary(r,f)+' ｜ '+intensity+'　！'+f.bang+'　♡ '+f.heart+'　濁点 '+f.mark+'　… '+f.pause+' ｜ flavorCatalog.ts L'+r.row+'</small><br>'+
    link('style','枠',a.source?'強さ '+strength(group,a.source)+' から抽選':'未配置')+'　'+link('contour','輪郭','通常')+
    (a.pool.length>1?'<small>　抽選候補　'+a.pool.map(nameOf).join('・')+'</small>':'')+
    '<small>　リンクで判定元を開く</small>';
  mark();show();
}
$('prev').onclick=()=>selectLine(visible[visible.findIndex(o=>o.r.id===selected)-1].r.id);
$('next').onclick=()=>selectLine(visible[visible.findIndex(o=>o.r.id===selected)+1].r.id);
$('rows').onclick=e=>{const row=e.target.closest('[data-id]');if(row)selectLine(+row.dataset.id)};
for(const k of ['filter','query','event','mode','old','current'])$(k).oninput=()=>renderRows(true);
function clearFilters(){
  for(const k of ['query','event','mode','old','current'])$(k).value='';
  $('filter').value='all';pin=catalogExample=null;
}
$('clear').onclick=()=>{clearFilters();renderRows(true)};
const moveButtons=(i,total)=>btn('up','↑',i?'':'disabled')+btn('down','↓',i<total-1?'':'disabled');
const handle='<span class="handle" draggable="true" title="ドラッグで移動">⠿</span>';
const groups={ep:'被快感',peak:'絶頂'};
const isActive=(k,id)=>plan()[k].includes(id);
const activePool=(k,i)=>plan().levels[k][i].filter(id=>isActive(k,id));
function levelControls(id,k){
  const enabled=isActive(k,id);
  return '<div class="levelControls"><label><input data-rank="'+k+'" type="checkbox" '+(enabled?'checked':'')+'>'+groups[k]+'</label>'+
    plan().levels[k].map((pool,i)=>{
      const on=pool.includes(id);
      return btn('level',strength(k,i+1),'data-k="'+k+'" data-level="'+i+'" aria-pressed="'+on+'" title="'+
        groups[k]+'の強さ '+strength(k,i+1)+(on?' から外す':' に追加')+'" '+(on?'class="chosen" ':'')+(enabled?'':'disabled'));
    }).join('')+'</div>';
}
function palette(){
  const use=paletteMode==='use';
  $('intro').innerHTML='<div class="row">'+btn('use','採用する枠',use?'class="chosen"':'')+btn('rank','強さ別に配置',use?'':'class="chosen"')+
    '<span class="grow"></span>被快感 '+plan().ep.length+' ／ 絶頂 '+plan().peak.length+'</div>';
  if(use){
    $('intro').innerHTML+='<p>場面にチェックを入れ、使う強さの数字を複数選べます。チェックを外しても配置は残ります。数字がすべて未選択なら条件一致時だけ使います。</p>'+
      '<p>見本を押すと試着・解除。⠿ をドラッグするか ↑ ↓ で見本の表示順だけを変更できます。</p>';
    const order=paletteOrder(styles,state.paletteOrder);
    return '<div class="palette">'+order.map((id,i)=>
      '<div class="listCard" data-group="palette" data-i="'+i+'" data-style="'+id+'">'+btn('try','<span class="samples">'+samples.map(([label],i)=>
        '<span>'+thumb(id,i)+label+'</span>').join('')+'</span>','title="'+styles[id]+'を試着 / 解除"')+
      '<div class="row order">'+handle+btn('try',styles[id],'class="flex"')+moveButtons(i,order.length)+'</div>'+
      levelControls(id,'ep')+levelControls(id,'peak')+'</div>').join('')+'</div>';
  }
  const k=rankKey;
  $('intro').innerHTML+='<div class="row">配置する場面 '+Object.entries(groups).map(([key,label])=>
    btn('group',label,'data-k="'+key+'" '+(key===k?'class="chosen"':''))).join('')+'<span class="grow"></span>'+
    btn('allMin','全段を以上','title="この場面のすべての段を「以上」にします"')+btn('allMax','全段を以下','title="この場面のすべての段を「以下」にします"')+'</div>'+
    '<p>左からドラッグして何段階にでも追加。段の間は移動、Ctrl を押しながらならコピー。× はその段からだけ外します。</p>'+
    '<p>「枠の条件」が優先。各段の「以上」は強い側、「以下」は弱い側の空き段にも使います。件数を押すとその強さの台詞を確認できます。</p>';
  const labels=k==='ep'?bands.slice(1):peakLabels.map((_,i)=>peakLabels.filter((label,j)=>
    peakStrength(strength(k,j+1),rankForView())===strength(k,i+1)).join('・')||'今回の対象外');
  const bank=plan()[k].map(id=>'<button data-act="try" draggable="true" data-source="bank" data-style="'+id+
    '" title="ドラッグで追加、クリックで試着">'+thumb(id)+styles[id]+'</button>').join('');
  return '<div class="board"><div class="bank"><h3>採用枠から追加</h3>'+(bank||'「採用する枠」で'+groups[k]+'にチェックを入れてください。')+
    '</div><div class="buckets">'+labels.map((label,i)=>{
      const pool=activePool(k,i);
      const source=resolveLevel(plan(),k,i+1);
      const op=plan().bounds[k][i];
      const bound=pool.length?btn('bound',operations[op],'class="bound" title="押すと'+(op==='>='?'以下':'以上')+'に切り替えます"'):'';
      const count=results.filter(({f,a})=>usesLevel(f,a,k,i)).length;
      return '<div class="bucket" data-slot="'+i+'"><div class="row"><b>強さ '+strength(k,i+1)+'</b>'+bound+'<small>'+label+'</small><span class="grow"></span>'+
        btn('showLevel',count+' 件','class="score" title="この段で判定する台詞に絞り込みます" '+(count?'':'disabled'))+'</div><div class="choices">'+
        (pool.map(id=>'<span draggable="true" data-source="'+i+'" data-style="'+id+'">'+
          btn('try',styles[id],'title="クリックで試着、ドラッグで移動"')+
          btn('level','×','data-k="'+k+'" data-level="'+i+'" title="強さ '+strength(k,i+1)+' から外す"')+'</span>').join('')||
          (source?'<small class="borrow">強さ '+strength(k,source)+' から抽選　'+activePool(k,source-1).map(nameOf).join('・')+'</small>':
          '<small class="missing">未配置 · ここに枠をドロップ</small>'))+'</div></div>';
    }).join('')+'</div></div>';
}
const fieldOpts=Object.fromEntries(Object.entries(fields).map(([k,[label]])=>[k,label]));
function conditionOptions(field,op,value,j){
  const selected=choicesOf(value),def=fields[field][1],numeric=typeof def==='number';
  const options=numeric?Array.from({length:def+1},(_,i)=>i):def;
  const groups=field==='state'?conditionGroups:{'':options};
  const body=Object.entries(groups).map(([title,values])=>{
    const items=values.filter(v=>field!=='scenario'||!['HP 0','失神'].includes(v)||selected.includes(v));
    return (title?'<b>'+esc(title)+'</b>':'')+items.map(v=>{
      const checked=selected.includes(v);
      return '<div class="choiceItem"><label><input data-key="choice" type="checkbox" value="'+esc(v)+'" '+
        (checked?'checked ':'')+(checked&&selected.length===1?'disabled':'')+'>'+esc(conditionLabel(field,v))+'</label>'+
        btn('only','のみ','title="この値だけを選択"')+'</div>';
    }).join('');
  }).join('');
  return '<div id="choices-'+j+'" class="choiceBox" hidden><div class="row"><small>'+
    (op==='!='?'選択した値をすべて除外':'いずれかに一致（OR）')+' ・ 1つ以上選択</small><span class="grow"></span>'+
    btn('choices','閉じる')+'</div><div class="choiceGrid'+(numeric?' numbers':'')+'">'+body+'</div></div>';
}
function condition([field,op,v],j){
  const def=fields[field][1],numeric=typeof def==='number';
  const multiple=Array.isArray(def)||numeric&&['=','!='].includes(op);
  return '<div data-j="'+j+'"><div class="condition"><select data-key="field" aria-label="条件" title="'+esc(fields[field][0])+'">'+opts(fieldOpts,field)+'</select>'+
    (field==='limited'?restrictionSelect(op,v)+btn('delCond','×','title="条件を外す"')+'</div></div>':
    '<select data-key="op" aria-label="判定">'+opts(numeric?operations:field==='contains'?{'=':'含む','!=':'含まない'}:{'=':'一致','!=':'以外'},op)+'</select>'+
    (multiple?btn('choices',esc(choiceLabel(field,v)),'class="choiceLabel" aria-expanded="false" aria-controls="choices-'+j+'" title="クリックで複数選択"'):
      '<input data-key="value" '+(numeric?'type="number" min="0" max="'+def+'"':'placeholder="語を読点で区切る"')+' value="'+esc(v)+'">')+btn('delCond','×','title="条件を外す"')+'</div>'+
    (multiple?conditionOptions(field,op,v,j):'')+'</div>');
}
function restrictionSelect(op,v){
  const value=restrictionValue(['limited',op,v]);
  const items=Object.fromEntries(['発動限定','あり','共通','なし',value].map(key=>[key,restrictionLabels[key]]));
  return '<select data-key="restriction" class="flex" aria-label="イキ我慢の台詞制限">'+opts(items,value)+'</select>';
}
function toggleChoices(row,open){
  row.querySelector('.choiceBox').hidden=!open;
  row.querySelector('.choiceLabel').setAttribute('aria-expanded',String(open));
}
function updateChoices(row,only){
  const inputs=[...row.querySelectorAll('[data-key="choice"]')];
  if(only)for(const input of inputs)input.checked=input===only;
  const rule=plan()[tab][+row.closest('[data-i]').dataset.i];
  const test=rule.when[+row.dataset.j];
  const selected=inputs.filter(t=>t.checked).map(t=>typeof fields[test[0]][1]==='number'?+t.value:t.value);
  if(!selected.length)return;
  for(const input of inputs)input.disabled=selected.length===1&&input.checked;
  test[2]=selected.length===1?selected[0]:selected;
  row.querySelector('.choiceLabel').textContent=choiceLabel(test[0],test[2]);
  updateTitle(row.closest('.rule'),rule);
  changed(false);
}
function conflictHint(rule){
  const names=contradictoryFields(rule).map(k=>fields[k][0]);
  return names.length?'「'+names.join('」「')+'」に該当する値がありません。「または」にする場合は、1行で複数選択し、重複する行を削除してください。':'';
}
function updateTitle(row,rule){
  const label=row.querySelector('.label');
  label.title=ruleName(rule);
  label.textContent=(+row.dataset.i+1)+'. '+label.title;
  row.querySelector('[data-key="name"]').placeholder=conditionTitle(rule);
  row.querySelector('.conflictHint').textContent=conflictHint(rule);
}
function describe(r,html=true){
  const description=conditionTitle(r);
  return html?esc(description):description;
}
function stylePicker(id){
  if(!('showPopover' in HTMLElement.prototype))
    return '<select aria-label="吹き出し枠" data-key="out">'+opts(styles,id)+'</select>';
  const items=Object.entries(styles).map(([key,name])=>
    '<div role="option" id="frame-'+key+'" data-frame="'+key+'" aria-selected="'+(key===id)+'">'+esc(name)+'</div>');
  return '<button type="button" id="frameButton" aria-haspopup="listbox" popovertarget="frameList" title="ホバーで見本を確認、クリックで確定、Escで取消">'+esc(styles[id])+'</button>'+
    '<div popover="auto" id="frameList" role="listbox" aria-label="吹き出し枠" tabindex="-1">'+items.join('')+'</div>';
}
function bindStylePicker(rule,update){
  const list=$('frameList'),button=$('frameButton');
  if(!list)return;
  const sample=list.parentElement.querySelector('.styleSample');
  const items=[...list.children],original=list.querySelector('[aria-selected="true"]');
  let active;
  // Only swap the cached sample while browsing. The plan and undo stack stay untouched.
  function preview(item){
    if(item===active)return;
    active?.classList.remove('previewing');
    active=item;
    item.classList.add('previewing');
    list.setAttribute('aria-activedescendant',item.id);
    const id=item.dataset.frame;
    sample.setAttribute('aria-label',styles[id]+'の台詞見本');
    sample.innerHTML=thumb(id);
    mountThumbs();
  }
  function commit(item){
    const id=item.dataset.frame;
    list.hidePopover();
    if(rule.out!==id){
      if(update)update(id);else{before();rule.out=id;changed()}
    }
    $('frameButton')?.focus({preventScroll:true});
  }
  list.onbeforetoggle=e=>{
    preview(original);
    if(e.newState==='closed')return;
    const box=button.getBoundingClientRect(),below=innerHeight-box.bottom-10,above=box.top-10;
    const down=below>=300||below>=above;
    Object.assign(list.style,{width:box.width+'px',left:box.left+'px',maxHeight:Math.min(300,down?below:above)+'px',
      top:down?box.bottom+4+'px':'auto',bottom:down?'auto':innerHeight-box.top+4+'px'});
  };
  list.ontoggle=e=>{
    if(e.newState!=='open'||!list.isConnected)return;
    list.scrollTop=original.offsetTop-(list.clientHeight-original.offsetHeight)/2;
    list.focus({preventScroll:true});
  };
  list.onpointerover=list.onpointermove=e=>{if(e.target.dataset.frame)preview(e.target)};
  list.onclick=e=>{if(e.target.dataset.frame)commit(e.target)};
  button.onkeydown=e=>{
    if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();list.showPopover()}
  };
  list.onkeydown=e=>{
    const index=items.indexOf(active);
    if(e.key==='Tab'||e.key==='Escape'){
      if(e.key==='Escape')e.preventDefault();
      list.hidePopover();button.focus({preventScroll:true});return;
    }
    if(e.key==='Enter'||e.key===' '){e.preventDefault();commit(active);return}
    const next={ArrowDown:index+1,ArrowUp:index-1,Home:0,End:items.length-1}[e.key];
    if(next===undefined)return;
    e.preventDefault();
    preview(items[Math.max(0,Math.min(items.length-1,next))]);
    active.scrollIntoView({block:'nearest'});
  };
}
function editRule(r){
  const style=tab==='style';
  const name='<input aria-label="ルール名（空欄で自動表示）" title="空欄のときは設定した条件を表示します" placeholder="'+esc(conditionTitle(r))+'" data-key="name" class="flex" value="'+esc(r.name)+'">';
  const output=style?stylePicker(r.out):'<select aria-label="輪郭" data-key="out">'+opts(cry,r.out)+'</select>';
  const header=style?'<div class="styleChoice">'+name+output+
    '<div class="styleSample" role="img" aria-label="'+esc(styles[r.out])+'の台詞見本">'+thumb(r.out)+'</div></div>':
    '<div class="row">'+name+output+'</div>';
  return '<div class="editBody">'+header+
    (r.when.length?'<p class="scenarioHint">同じ行の複数選択は「または」、行と行は「かつ」です。</p>':'')+
    r.when.map(condition).join('')+
    '<p role="status" class="conflictHint">'+esc(conflictHint(r))+'</p>'+
    (r.when.some(([key,,value])=>key==='scenario'&&choicesOf(value).some(v=>['HP 0','失神'].includes(v)))?'<p class="scenarioHint">旧設定です。HP0後・失神中には抽選がないため、一致する台詞はありません。無言の枠は専用枠タブで変更できます。</p>':'')+
    (r.when.some(([key])=>key==='scenario')?'<p class="scenarioHint">寄生ありは通常・媚毒のV/A合計が1以上（以外は0）。侵襲は寄生あり、またはV/A/Mの挿入・侵入中。我慢中はイキ我慢の発動待ちです。</p>':'')+
    (r.when.some(([key])=>key==='outcome')?'<p class="scenarioHint">上限まで上がる途中は「イキ我慢発動前」、到達時は「イキ我慢発動」、届かない時は「イキ我慢未発動」です。非絶頂にはこの3つ、絶頂には我慢解放絶頂を含みます。専用の条件を上に置くと優先できます。</p>':'')+
    (r.when.some(([key])=>key==='limited')?'<p class="scenarioHint">台詞の登録条件を選びます。発動・未発動の両方で使える我慢台詞も含めて判定する場合は「絶頂関連」で結果を指定します。</p>':'')+
    '<div class="row">'+btn('addCond','＋ 条件を追加')+btn('copy','直下に複製',tab==='style'?'title="複製後に枠だけを変えると抽選になります"':'title="選択中のルールだけをすぐ下にコピーします"')+btn('delete','ルール削除')+'<div class="grow"></div>'+btn('expand','閉じる')+'</div></div>';
}
function specialEditor(){
  const item=results.find(o=>o.r.id===selected);
  $('intro').innerHTML='右の一覧で台詞を選び、左で枠と輪郭を変更します。通常ルール・採用チェックより優先します。<p>本体の指定をすべて表示中です。シミュレーション状態は適用しません。</p>';
  const categories=['HP0直前',...new Set(special.map(r=>r.category).filter(c=>c!=='HP0直前')),''];
  const labels=categories.map(c=>{
    const entries=special.filter(r=>!c||r.category===c);
    const modified=entries.filter(({fixed})=>{
      const a=plan().special?.[fixed.key],b=base().special?.[fixed.key];
      return __STUDIO__?outputChanged({a:a??fixed,b:b??fixed}):a;
    }).length;
    return '<button class="'+(c===category?'chosen':'')+'" data-category="'+esc(c)+'">'+esc(c||'すべて')+'　'+entries.length+(modified?(__STUDIO__?' 差 ':' ●')+modified:'')+'</button>';
  }).join('');
  const page=$('editor');
  page.innerHTML='<div class="specialCard"></div><div class="categories">'+labels+'</div>';
  for(const el of page.querySelectorAll('[data-category]'))el.onclick=()=>{
    category=el.dataset.category;clearFilters();$('try').value='';selected=0;$('scroll').scrollTop=0;recalc();
  };
  if(!item)return;
  const {r,a}=item,{key,bubble,cry:shape}=r.fixed;
  const current=plan().special?.[key];
  const card=page.querySelector('.specialCard');
  card.innerHTML='<small>'+esc(r.category)+' ・ '+esc(r.file)+' L'+r.row+'</small><h3>'+esc(r.text)+'</h3>'+
    '<p>'+esc(r.requirement||r.condition||'同じ場面の先行条件に当てはまらない場合')+(r.gag&&!r.requirement?'　Gagged':'')+'</p>'+
    '<div class="styleChoice">'+stylePicker(a.bubble)+'<select id="specialCry" aria-label="専用の輪郭">'+opts(cry,a.cry)+'</select>'+
    '<div class="styleSample" role="img" aria-label="枠の見本">'+thumb(a.bubble)+'</div></div>'+
    '<div class="row">元の定義　'+chip(bubble,'style')+chip(shape)+'<button id="restoreFixed" '+(current?'':'disabled')+'>元に戻す</button></div>';
  function set(b,c){
    before();$('try').value='';
    const table=plan().special??={};
    if(b===bubble&&c===shape)delete table[key];
    else table[key]={bubble:b,cry:c};
    changed();
  }
  $('specialCry').onchange=e=>set(a.bubble,e.target.value);
  $('restoreFixed').onclick=()=>set(bubble,shape);
  const fallback=card.querySelector('[data-key="out"]');
  if(fallback){fallback.removeAttribute('data-key');fallback.onchange=e=>set(e.target.value,a.cry)}
  bindStylePicker({out:a.bubble},id=>set(id,a.cry));
  mountThumbs();
}
function contourSection(rule){
  for(const [field,op,value] of rule.when){
    if(op!=='='||choicesOf(value).length!==1)continue;
    const v=choicesOf(value)[0];
    if(field==='state'&&['素数','我慢'].includes(v))return v==='我慢'?'イキ我慢':v;
    if(field==='mode')return v;
  }
  return '共通';
}
function contourLink(i,label,used=false){
  return btn('locate',label,(used?'class="used" ':'')+'data-target="'+i+'" title="'+esc(ruleName(plan().contour[i]))+'"');
}
function impactText(rule,stats){
  const higher=[...stats.blocked].sort(([a],[b])=>a-b).map(([i,n])=>contourLink(i,'#'+(i+1)+'　'+n+'件'));
  const fallback=[...stats.next].map(([shape,n])=>chip(shape)+' '+n+'件'+(shape===rule.out?'（同じ）':''));
  return '<div>先に採用された条件　'+(higher.join(' ')||'なし')+'</div>'+
    '<div>この条件を外した場合　'+(!rule.enabled?'現在は無効です':fallback.join('　')||'変化なし')+'</div>';
}
function editor(){
  document.querySelectorAll('nav button').forEach(el=>el.classList.toggle('active',el.dataset.tab===tab));
  if(isSpecial())return specialEditor();
  if(tab==='palette'){
    const scroll=['bank','buckets'].map(c=>$('editor').querySelector('.'+c)?.scrollTop??0);
    $('editor').innerHTML=palette();
    $('editor').querySelectorAll('.bank,.buckets').forEach((el,i)=>el.scrollTop=scroll[i]);
  }else{
    const contour=tab==='contour';
    $('intro').innerHTML=(contour?
      '上から最初に一致した有効な条件を採用し、該当なしなら通常です。名前で編集、⠿ で移動。'+
      '<p>「採用」は優先順を反映、「一致」は単独で判定。件数を押すと一覧、条件を開くと外した場合の影響を確認できます。</p>'+
      '<div id="trace"></div>':
      '色や装飾を決めます。未採用の枠は飛ばし、一致しなければ強さの配置を使います。'+
      '<p>最初の一致を優先。同じ条件を「直下に複製」して枠だけ変えると、連続する候補から等確率で抽選します。名前で編集、⠿ で移動、件数で絞り込み。</p>')+
      '<p>全'+data.length+'件から専用枠を除き、登録先ごとに判定。同じ台詞は各条件に最大1件ずつ数えます。</p>'+
      '<div class="row">'+btn('add','＋ 先頭にルールを追加')+btn('allOn','全て有効')+btn('allOff','全て無効')+'</div>';
    const scores=contour?'<div class="pair">'+btn('pin','採用','class="score" title="実際に採用される台詞を表示"')+
      btn('single','一致','class="single" title="優先順と有効・無効を無視して一致する台詞を表示"')+'</div>':btn('pin','0','class="score" title="該当行を表示"');
    $('editor').innerHTML=plan()[tab].map((r,i)=>
    (contour&&plan().kind===3?'<h3 class="branch" hidden></h3>':'')+
    '<div class="rule '+(r.enabled?'':'off')+'" data-group="'+tab+'" data-i="'+i+'"><div class="ruleHead">'+handle+
      '<input type="checkbox" aria-label="使用" data-key="enabled" '+(r.enabled?'checked':'')+'>'+
      btn('expand',esc((i+1)+'. '+ruleName(r)),'class="label" title="'+esc(ruleName(r))+'"')+chip(r.out,tab)+scores+moveButtons(i,plan()[tab].length)+'</div>'+
      (expanded===i?(contour?'<div class="impact"></div>':'')+editRule(r):r.name.trim()?'<div class="ruleText" data-act="expand">'+describe(r)+'</div>':'')+'</div>').join('');
  }
  if(tab==='palette'||tab==='style'&&expanded!==null)mountThumbs();
  if(tab==='style'&&expanded!==null)bindStylePicker(plan().style[expanded]);
  mark();
}
function mark(){
  if(isSpecial())return;
  const r=visible.find(o=>o.r.id===selected);
  document.querySelectorAll('#editor [data-style]').forEach(el=>el.classList.toggle('hit',el.dataset.style===($('try').value||r?.a.bubble)));
  if(tab==='palette')return;
  const totals=globalTotals(tab);
  const lotteries=tab==='style'?lotteryIndices(plan()):null;
  const trace=[],winner=r?.a[tab];
  let previousSection;
  document.querySelectorAll('#editor .rule').forEach((el,i)=>{
    const rule=plan()[tab][i];
    if(!rule||el.dataset.group!==tab)return;
    el.classList.toggle('hit',i===winner);
    el.classList.toggle('lottery',!!lotteries?.has(i));
    if(tab==='style'){el.querySelector('.score').textContent=totals[i];return}
    const heading=el.previousElementSibling;
    if(heading?.classList.contains('branch')){
      const section=contourSection(rule);
      heading.hidden=section===previousSection;
      heading.textContent=section;
      previousSection=section;
    }
    const match=r&&!r.f.fixed&&ruleMatches(r.f,rule);
    el.classList.toggle('also',!!match&&i!==winner);
    if(match)trace.push(contourLink(i,(i===winner?'採用 ':rule.enabled?'':'無効 ')+'#'+(i+1),i===winner));
    el.querySelector('.score').textContent='採用 '+totals[i].used;
    el.querySelector('.single').textContent='一致 '+totals[i].matched;
    const impact=el.querySelector('.impact');
    if(impact)impact.innerHTML=impactText(rule,totals[i]);
  });
  if(tab==='contour'&&$('trace'))$('trace').innerHTML=!r?'':r.f.fixed?'選択中は専用枠です':
    '選択中の一致　'+(winner<0?'通常（該当なし） ':'')+trace.join(' ');
}
function jump(k,i=null){
  if(k===tab&&k==='special'&&i===null)return;
  const switchList=k==='special'||isSpecial();
  tab=k;expanded=k==='special'?null:i;
  if(switchList){
    clearFilters();$('try').value='';
    if(k==='special'){
      const target=special.find(r=>r.id===i);
      if(target)category=target.category;
      selected=target?.id??0;
    }else{
      const key=special.find(x=>x.id===selected)?.fixed.key;
      selected=key?data.find(r=>r.fixed?.key===key)?.id??0:0;
    }
    $('scroll').scrollTop=0;
    recalc();
    if(k==='special'){
      $('editor').scrollTop=0;
      $('rows').querySelector('.selected')?.scrollIntoView({block:'nearest'});
      return;
    }
  }
  editor();$('editor').scrollTop=0;
  if(i!=null)$('editor').querySelector('[data-i="'+i+'"]')?.scrollIntoView({block:'nearest'});
}
document.querySelector('nav').onclick=e=>{if(e.target.dataset.tab)jump(e.target.dataset.tab)};
$('detail').onclick=e=>{
  if(e.target.dataset.act==='fatal')return changeOutcome('fatal');
  const {index,tab:k}=e.target.dataset;
  if(!k)return;
  if(+index>=0)return jump(k,+index);
  if(k==='contour')return jump(k);
  const {f,a}=visible.find(o=>o.r.id===selected);
  rankKey=f.event==='被快感'?'ep':'peak';paletteMode='rank';jump('palette');
  pane.querySelector('[data-slot="'+((a.source??placementLevel(f))-1)+'"]').scrollIntoView({block:'nearest'});
};
function move(k,i,to){
  if(k==='palette'){
    const order=paletteOrder(styles,state.paletteOrder);
    if(i===to||to<0||to>=order.length)return;
    before();order.splice(to,0,...order.splice(i,1));state.paletteOrder=order;
    save();editor();
    pane.querySelector('[data-i="'+to+'"]').scrollIntoView({block:'nearest'});
    return;
  }
  if(i===to||to<0||to>=plan()[k].length)return;
  before();const list=plan()[k],open=list[expanded],pinned=pin?.tab===k&&list[pin.i];
  list.splice(to,0,...list.splice(i,1));
  if(pinned)pin.i=list.indexOf(pinned);
  if(k===tab)expanded=open?list.indexOf(open):null;
  changed();
}
for(const k of ['intro','editor'])$(k).onclick=e=>{
  const action=e.target.closest('[data-act]')?.dataset.act;
  if(!action)return;
  if(action==='locate')return jump('contour',+e.target.closest('button').dataset.target);
  const el=e.target.closest('[data-i]'),i=Number(el?.dataset.i),list=plan()[tab];
  if(action==='choices'||action==='only'){
    const row=e.target.closest('[data-j]');
    const open=action==='choices'&&row.querySelector('.choiceBox').hidden;
    if(action==='only'){
      before();updateChoices(row,e.target.closest('.choiceItem').querySelector('input'));
    }
    toggleChoices(row,open);
    if(!open)row.querySelector('.choiceLabel').focus({preventScroll:true});
    return;
  }
  if(action==='try'){
    const id=e.target.closest('[data-style]').dataset.style;
    $('try').value=$('try').value===id?'':id;show();mark();return;
  }
  if(action==='group'){
    rankKey=e.target.closest('button').dataset.k;
    if(pin?.group&&pin.group!==rankKey){pin=null;renderRows(true)}
    editor();return;
  }
  if(action==='showLevel'){
    clearFilters();$('try').value='';
    pin={group:rankKey,i:+e.target.closest('[data-slot]').dataset.slot};
    renderRows(true);return;
  }
  if(action==='bound'||action==='allMin'||action==='allMax'){
    const ops=plan().bounds[rankKey];
    before();
    if(action==='bound'){
      const n=+e.target.closest('[data-slot]').dataset.slot;
      ops[n]=ops[n]==='>='?'<=':'>=';
    }else ops.fill(action==='allMin'?'>=':'<=');
    changed();return;
  }
  if(action==='level'){
    const {k,level}=e.target.closest('button').dataset,id=e.target.closest('[data-style]').dataset.style;
    const pool=plan().levels[k][level],pos=pool.indexOf(id);
    before();
    if(pos<0)assignLevel(plan(),k,id,+level);else pool.splice(pos,1);
    changed();return;
  }
  if(action==='expand'){
    expanded=expanded===i?null:i;editor();
    if(expanded!==null&&tab==='style')pane.querySelector('.styleChoice')?.scrollIntoView({block:'nearest'});
    return;
  }
  if(action==='up'||action==='down'){move(el.dataset.group,i,i+(action==='up'?-1:1));return}
  if(action==='use'||action==='rank'){paletteMode=action;jump('palette');return}
  if(action==='pin'||action==='single'){
    clearFilters();pin={tab,i,single:action==='single',redrawn:new Set()};overview=true;state.reviewBand=null;
    $('try').value='';$('scroll').scrollTop=0;
    recalc();return;
  }
  before();
  const pinned=pin?.tab===tab&&list[pin.i];
  switch(action){
    case 'add':
      list.unshift({name:'',enabled:true,out:tab==='style'?'honey':'loose',when:[['contains','=','']]});
      expanded=0;$('editor').scrollTop=0;break;
    case 'copy':list.splice(i+1,0,{...structuredClone(list[i]),name:''});expanded=i+1;break;
    case 'delete':list.splice(i,1);expanded=null;break;
    case 'delCond':list[i].when.splice(+e.target.closest('[data-j]').dataset.j,1);break;
    case 'addCond':list[i].when.push(['event','=','被快感']);break;
    case 'allOff':case 'allOn':for(const r of list)r.enabled=action==='allOn';break;
  }
  if(pinned)pin=list.includes(pinned)?{...pin,i:list.indexOf(pinned)}:null;
  changed();
};
const pane=$('editor');
pane.onfocusin=()=>editTarget=null;
pane.oninput=e=>{
  const t=e.target,{rank,key:k}=t.dataset;
  if(!rank&&!k)return;
  if(editTarget!==t||t.type==='checkbox'||t.tagName==='SELECT')before();
  editTarget=t;
  if(k==='choice'){updateChoices(t.closest('[data-j]'));return}
  if(rank){
    const order=plan()[rank],id=t.closest('[data-style]').dataset.style;
    if(t.checked)order.push(id);else order.splice(order.indexOf(id),1);
    changed();return;
  }
  const rule=plan()[tab][+t.closest('[data-i]').dataset.i],editing=t.type==='text'||t.type==='number';
  if(k==='enabled')rule.enabled=t.checked;
  else if(k==='out'||k==='name')rule[k]=t.value;
  else{
    const test=rule.when[+t.closest('[data-j]').dataset.j];
    if(k==='field'){
      const choices=fields[t.value][1];
      test.splice(0,3,t.value,typeof choices==='number'?'>=':'=',Array.isArray(choices)?choices[0]:choices?1:'');
    }else if(k==='restriction'){
      test[1]=t.value==='none'?'!=':'=';
      test[2]=['none','all'].includes(t.value)?['あり','なし']:t.value;
    }else if(k==='op'){
      test[1]=t.value;
      if(Array.isArray(test[2])&&['>=','<='].includes(t.value))
        test[2]=t.value==='>='?Math.min(...test[2]):Math.max(...test[2]);
    }
    else if(t.type==='number'){
      if(t.value==='')return;
      test[2]=Math.max(0,Math.min(+t.max,Math.round(+t.value)));t.value=test[2];
    }else test[2]=t.value;
  }
  if(editing)updateTitle(t.closest('.rule'),rule);
  changed(!editing);
};
pane.onchange=e=>{if(e.target.type==='number'&&e.target.value==='')editor()};
function finishDrag(){
  drag=null;pane.querySelector('.drop')?.classList.remove('drop');
}
pane.ondragstart=e=>{
  const source=e.target.closest('[data-source]');
  if(source){
    const from=source.dataset.source;
    drag={id:source.dataset.style,from:from==='bank'?null:+from};
    e.dataTransfer.setData('text/plain',styles[drag.id]);
    e.dataTransfer.effectAllowed='copyMove';
    return;
  }
  const el=e.target.closest('.handle')?.closest('[data-i]');if(!el){e.preventDefault();return}
  drag={k:el.dataset.group,i:+el.dataset.i};e.dataTransfer.setData('text/plain',drag.i);e.dataTransfer.effectAllowed='move';
};
pane.ondragover=e=>{
  if(!drag)return;
  const el=e.target.closest(drag.id?'[data-slot]':'[data-i]');
  if(!el||(!drag.id&&el.dataset.group!==drag.k))return;
  e.preventDefault();
  if(drag.id)e.dataTransfer.dropEffect=drag.from===null||e.ctrlKey?'copy':'move';
  const prev=pane.querySelector('.drop');
  if(prev!==el){prev?.classList.remove('drop');el.classList.add('drop')}
};
pane.ondrop=e=>{
  if(!drag)return;
  e.preventDefault();
  const item=drag;finishDrag();
  if(item.id){
    const slot=e.target.closest('[data-slot]');
    if(!slot)return;
    const to=+slot.dataset.slot;
    if(plan().levels[rankKey][to].includes(item.id))return;
    before();
    assignLevel(plan(),rankKey,item.id,to,e.ctrlKey?null:item.from);
    changed();
    return;
  }
  const el=e.target.closest('[data-i]');
  if(el?.dataset.group===item.k)move(item.k,item.i,+el.dataset.i);
};
pane.ondragend=finishDrag;
function catalogGroups(){
  const side=$('side').value;
  return breakdown(results,side==='b'?base():plan(),side,compareLine);
}
function renderCatalog(){
  const groups=catalogGroups(),side=$('side').value;
  $('catalogTitle').textContent=plan().name+'　／　'+base().name+'　｜　元の被快感 '+(rankForView()??'指定なし')+(overview?'　全台詞の登録条件':'　シミュレーション状態 '+scene());
  $('caption').textContent=side==='source'?'本体の発生条件ごとに全'+results.length+'件を分類。台詞を押すと比較に戻ります。':
    '全'+results.length+'件を登録先ごとに判定。同じ台詞が複数のルールに載ることがあります。単独一致は優先順や有効・無効を無視した件数です。';
  const byId=new Map(results.map(({r,f})=>[r.id,f.registrations]));
  $('expandAll').textContent='すべて開く';
  $('groupList').innerHTML=groups.map(({name,items,rule,index,matches})=>
    '<details><summary>'+esc(name)+(rule?'　'+chip(rule.out)+(rule.enabled?'':'　無効'):'')+
    '　'+items.length+'件'+(rule?'　<small>単独一致 '+matches+'件</small>':'')+'</summary>'+
    (rule?'<p>'+describe(rule)+(side==='a'?btn('editRule','この条件を編集','data-index="'+index+'"'):'')+'</p>':'')+
    items.map(({r,f,a,b})=>'<button data-row="'+r.id+'" data-example="'+(byId.get(r.id)?.indexOf(f)??-1)+'"><span><small>'+esc(summary(r,f))+' ・ 強さ '+f.level+' ・ L'+r.row+'</small><br>'+esc(r.text)+'</span>'+
      '<span>'+(__STUDIO__?'':'前回　'+previous(r)+'<br>')+'編集　'+cry[a.cry]+(__STUDIO__?'<br>本体　':'<br>比較　')+cry[b.cry]+'</span></button>').join('')+'</details>').join('');
  $('groupList').scrollTop=0;
}
$('breakdown').onclick=()=>{
  stopSequence();
  $('side').innerHTML=opts({a:'輪郭条件 ・ '+plan().name,b:'輪郭条件 ・ '+base().name,source:'本体の発生条件'},'a');
  renderCatalog();$('catalog').showModal();
};
$('side').onchange=renderCatalog;
$('expandAll').onclick=()=>{
  const expand=!!$('groupList').querySelector('details:not([open])');
  for(const d of $('groupList').querySelectorAll('details'))d.open=expand;
  $('expandAll').textContent=expand?'すべて閉じる':'すべて開く';
};
$('groupList').onclick=e=>{
  const t=e.target.closest('button');if(!t)return;
  $('catalog').close();
  if(t.dataset.row){
    clearFilters();$('try').value='';
    if(+t.dataset.example>=0)catalogExample={id:+t.dataset.row,index:+t.dataset.example};
    renderRows();selectLine(+t.dataset.row);
  }else jump('contour',+t.dataset.index);
};
$('groupCsv').onclick=()=>{
  const csv=[['分類','条件','本体の発生条件','行','台詞','種類','共通強さ',...(__STUDIO__?[]:['前回']),plan().name,'採用条件',base().name,'採用条件','元の被快感','シミュレーション状態']];
  for(const {name,rule,items} of catalogGroups())for(const {r,f,a,b} of items)csv.push([
    name,rule?describe(rule,false):'',sourceGroup({r}),r.row,r.text,f.mode,f.level,...(__STUDIO__?[]:[previous(r)]),
    cry[a.cry],ruleName(plan().contour[a.contour])??'',cry[b.cry],ruleName(base().contour[b.contour])??'',rankForView()??'',scene()]);
  saveCsv('条件別の台詞一覧.csv',csv);
};
syncPlans();recalc();editor();setup();
