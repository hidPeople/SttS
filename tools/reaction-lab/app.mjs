import {actingLabel,sequence,breakdown,sourceGroup,paletteOrder} from './study.mjs';
import {features,fields,bands,preset,classify,assignLevel,loadPlans,operations,resolveLevel,peakLabels,placementLevel,strength,peakStrength,conditionLabel,conditionGroups} from './rules.mjs';
import {reactionStyles as styles,cryNames} from '../data-editor/public/reaction-labels.js';
import {REACTION_UI as ui,REACTION_SHAPES as shapes} from '../../src/data/reactions.ts';
import {reactionLine} from '../../src/models/reactionLayout.ts';
import {reactionLayers,reactionPainter} from '../../src/ui/reactionArt.ts';
const previous=r=>r.review?cry[r.review]:'未評価';
const data=__ROWS__, cry={normal:'通常',...cryNames}, key='stts-reaction-lab-v3';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const opts=(items,value)=>Object.entries(items).map(([id,name])=>'<option value="'+esc(id)+'" '+(id==value?'selected':'')+'>'+esc(name)+'</option>').join('');
const named=items=>Object.fromEntries(items.map(i=>[i,i]));
const chip=(v,k='contour')=>'<span class="chip '+(k==='style'||v==='normal'?'normal':cry[v].startsWith('ふ')?'soft':'')+'">'+(k==='style'?styles[v]:cry[v])+'</span>';
const btn=(act,t,attrs='')=>'<button data-act="'+act+'" '+attrs+'>'+t+'</button>';
const plan=()=>state.plans[state.index], base=()=>state.plans[state.other];
const scene=()=>state.scene;
const defaultState=()=>({plans:[preset(),preset(1),preset(2)],index:0,other:1,scene:'追加なし'});
let state=defaultState(),undo=[],editTarget=null,expanded=null,drag=null,pin=null;
let tab='palette',paletteMode='use',rankKey='ep',selected=0,vertical=true,results=[],visible=[],saveTimer;
const rerolls=new Map();
try{
  const saved=JSON.parse(localStorage.getItem(key)??localStorage.getItem('stts-reaction-lab-v2')??localStorage.getItem('stts-reaction-lab-v1'));
  state=loadPlans(saved,styles,cry)??state;
}catch{}
function before(){
  undo.push(JSON.stringify(state));if(undo.length>40)undo.shift();$('undo').disabled=false;
}
function save(){
  clearTimeout(saveTimer);
  try{localStorage.setItem(key,JSON.stringify(state));$('saved').textContent='自動保存済み'}
  catch{$('saved').textContent='保存不可・書き出し推奨'}
}
function changed(redraw=true){
  $('saved').textContent='保存中';clearTimeout(saveTimer);saveTimer=setTimeout(save,240);
  recalc();if(redraw)editor();else mark();
}
window.addEventListener('pagehide',save);
function syncPlans(){
  const names=state.plans.map((p,i)=>p.name||'案 '+(i+1));
  $('plan').innerHTML=opts(names,state.index);
  $('other').innerHTML=opts(Object.fromEntries(names.map((n,i)=>[i,n]).filter(([i])=>i!==state.index)),state.other);
  $('scene').value=scene();$('triggerBand').value=state.triggerBand??'';$('name').value=plan().name;$('undo').disabled=!undo.length;$('remove').disabled=names.length<3;
}
function fresh(){
  expanded=pin=editTarget=null;syncPlans();changed();
}
$('scene').innerHTML=opts(named(fields.scenario[1]));
$('triggerBand').innerHTML='<option value="">指定なし</option>'+bands.slice(1).map((label,i)=>
  '<option value="'+(i+1)+'">'+(i+1)+'　'+label+'</option>').join('');
$('triggerBand').onchange=()=>{
  before();state.triggerBand=+$('triggerBand').value||null;
  if(pin?.group==='peak')pin=null;
  changed();
};
$('scene').onchange=()=>{before();state.scene=$('scene').value;changed()};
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
$('undo').onclick=()=>{if(undo.length){state=JSON.parse(undo.pop());fresh()}};
$('remove').onclick=()=>{
  if(state.plans.length<=2||!confirm('編集中の案を削除しますか？'))return;
  before();state.plans.splice(state.index,1);state.index=0;state.other=1;fresh();
};
$('reset').onclick=()=>{
  if(!confirm('編集中の案の採用枠・強さ・条件を、元の初期案に戻しますか？'))return;
  before();state.plans[state.index]={...preset(plan().kind),name:plan().name};fresh();
};
function download(name,value,mime){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type:mime}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('download').onclick=()=>download('吹き出し比較設定.json',JSON.stringify(state,null,2),'application/json');
$('upload').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  try{const s=loadPlans(JSON.parse(await e.target.files[0].text()),styles,cry);if(!s)throw Error();
    before();state=s;fresh();
  }catch{alert('設定を読み込めませんでした。このページから書き出した JSON を選択してください。')}
  e.target.value='';
};
$('help').onclick=()=>document.querySelector('dialog').showModal();
$('csv').onclick=()=>{
  const csv=[['現行行','場面','条件','日本語','レビュー輪郭',plan().name,'枠','判定ルール',base().name,'比較枠','仮の状態','絶頂の元の被快感','点滅基準','共通強さ'],
    ...visible.map(({r,f,a,b})=>[r.row,r.event,summary(r,f),r.text,previous(r),cry[a.cry],styles[a.bubble]??'なし',
      plan().contour[a.contour]?.name??'通常',cry[b.cry],styles[b.bubble]??'なし',scene(),f.triggerBand??'',f.base??'',f.level])];
  saveCsv('吹き出し比較.csv',csv);
};
function saveCsv(filename,csv){
  download(filename,'\uFEFF'+csv.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
}
new ResizeObserver(()=>document.documentElement.style.setProperty('--header',document.querySelector('header').offsetHeight+'px')).observe(document.querySelector('header'));

// Reuse the game's painter, aspect ratio, line wrapping and random seed across all three examples.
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
  ready=true;$('sequence').disabled=false;show(true);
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
  const item=results.find(o=>o.r.id===selected);
  if(!item)return;
  const {r,a,b,f}=item,tryOn=$('try').value;
  const cards=[[r.review?'前回の輪郭':'未評価・標準見本',a.bubble,r.review??'normal'],[plan().name,a.bubble,a.cry],[base().name,b.bubble,b.cry]];
  const id=JSON.stringify([r.id,tryOn,vertical,rerolls.get(r.id)?.seed,cards]);
  if(!force&&drawId===id)return;
  drawId=id;cancelAnimationFrame(frame);
  $('stages').innerHTML=cards.map(([label,style,shape],i)=>'<div class="stage"><small>'+(i===1?'編集中　':i===2?'比較　':'')+esc(label)+'</small><canvas></canvas><b>'+cry[shape]+'</b><small>'+(tryOn?'試着　':'')+nameOf(tryOn||style)+'</small></div>').join('');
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
  const rank=state.triggerBand??5,gag=$('gag').checked,trial=$('try').value;
  const steps=sequence(data,[plan(),base()],rank,scene(),gag,trial,Math.random,$('origin').value);
  const labels=['前回の輪郭','編集中　'+plan().name,'比較　'+base().name];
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
      if(!col)el.firstElementChild.textContent=r.review?'前回の輪郭':'未評価・標準見本';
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
$('gag').onchange=()=>stopSequence();
$('play').onclick=()=>show(true,true);
$('seed').onclick=()=>{
  // Use one random draw for both plans to keep identical pools comparable.
  rerolls.set(selected,{draw:Math.random(),seed:(rerolls.get(selected)?.seed??41)+1});
  $('try').value='';
  recalc();
};
$('direction').onclick=()=>{vertical=!vertical;$('direction').textContent=vertical?'縦書き':'横書き';show(true)};
$('try').innerHTML=opts({'':'自動',...styles});$('try').onchange=()=>{show();mark()};
function summary(r,f){
  return [r.state==='HP0直前'||r.state==='渇望解除'?'絶頂（回数不問）':r.event,actingLabel(r,f.conditions),r.band?bands[r.band]:r.flash===0?'一括':r.flash?'点滅'+r.flash+'回':'',f.mode,
    r.gag?'Gagged':'',r.state==='一般'?'':r.state,r.limited?'未発動限定':''].filter(Boolean).join(' · ');
}
$('filter').innerHTML=opts({new:'未評価・追加分',edited:'改稿分',miss:'レビューと差あり',all:'すべて',same:'一致のみ',changed:'案同士で輪郭が違う',style:'案同士で枠が違う',better:'編集案だけ一致',worse:'比較案だけ一致'});
$('event').innerHTML=opts({'':'全場面',...named(fields.event[1])});
$('mode').innerHTML=opts({'':'台詞・思考',...named(fields.mode[1])});
$('old').innerHTML=opts({'':'前回の輪郭',...cry});$('current').innerHTML=opts({'':'編集中の輪郭',...cry});
function recalc(){
  $('progression').innerHTML=peakLabels.map((name,i)=>{
    const base=strength('peak',i+1),level=peakStrength(base,state.triggerBand);
    return '<span>'+name+' <b class="'+(level>base?'raised':'')+'">'+level+'</b></span>';
  }).join(' → ');
  results=data.map(r=>{
    const f=features(r,scene(),state.triggerBand),draw=rerolls.get(r.id)?.draw;
    return {r,f,a:classify(plan(),f,draw),b:classify(base(),f,draw)};
  });
  const reviewed=results.filter(o=>o.r.review);
  const score=k=>reviewed.filter(o=>o.r.review===o[k].cry).length;
  $('score').textContent='輪郭一致 '+score('a')+' / '+reviewed.length+'　未評価 '+(results.length-reviewed.length);
  $('otherScore').textContent='比較案 '+score('b')+' 件一致';
  $('editing').textContent='編集中　'+(plan().name||'名称未設定');
  $('planInfo').textContent='枠 '+plan().style.length+' 条件 ／ 輪郭 '+plan().contour.length+' 条件';
  $('activeHead').textContent=plan().name;$('otherHead').textContent=base().name;
  renderRows(false);
}
function usesLevel(f,a,k,i){
  return (f.event==='被快感')===(k==='ep')&&placementLevel(f)===i+1&&a.style<0;
}
function renderRows(reset=false){
  const q=$('query').value.toLowerCase().trim();
  visible=results.filter(({r,f,a,b})=>{
    const same=r.review===a.cry,sameB=r.review===b.cry;
    const filter={new:!r.review,edited:r.revised,miss:r.review&&!same,same,all:true,changed:a.cry!==b.cry,style:a.bubble!==b.bubble,better:same&&!sameB,worse:!same&&sameB};
    if(!filter[$('filter').value]||$('event').value&&r.event!==$('event').value||$('mode').value&&f.mode!==$('mode').value
        ||$('old').value&&r.review!==$('old').value||$('current').value&&a.cry!==$('current').value)return false;
    if(pin&&(pin.group?!usesLevel(f,a,pin.group,pin.i):a[pin.tab]!==pin.i))return false;
    return !q||[r.text,r.row,summary(r,f),nameOf(a.bubble),nameOf(b.bubble),plan().contour[a.contour]?.name,plan().style[a.style]?.name]
      .join(' ').toLowerCase().includes(q);
  });
  $('count').textContent=visible.length+'件'+(pin?'・'+(pin.group?groups[pin.group]+' 強さ':pin.tab==='style'?'枠':'輪郭')+' '+strength(pin.group,pin.i+1):'');
  $('rows').innerHTML=visible.map(({r,f,a,b})=>{
    const cell=p=>'<td class="'+(!r.review?'':p.cry===r.review?'same':'diff')+'">'+cry[p.cry]+'<small>'+nameOf(p.bubble)+'</small></td>';
    return '<tr data-id="'+r.id+'"><td><small>'+summary(r,f)+'</small>'+esc(r.text)+'</td><td>'+previous(r)+'</td>'+cell(a)+cell(b)+'</tr>';
  }).join('')||'<tr><td colspan="4">該当する台詞がありません。プレビューには直前の台詞を残しています。</td></tr>';
  if(reset)$('scroll').scrollTop=0;
  // Keep the example stable while a slider, keyword or rule is being edited.
  if(!selected||reset&&!visible.some(o=>o.r.id===selected))selected=visible[0]?.r.id??selected;
  selectLine(selected,false);
}
function selectLine(id,reveal=true){
  selected=id;
  const {r,f,a}=results.find(o=>o.r.id===id);
  const i=visible.findIndex(o=>o.r.id===id);
  $('prev').disabled=i<=0;$('next').disabled=i===visible.length-1;
  $('rows').querySelector('.selected')?.classList.remove('selected');
  const tr=$('rows').querySelector('[data-id="'+id+'"]');tr?.classList.add('selected');
  if(reveal&&tr){
    const box=$('scroll').getBoundingClientRect(),rect=tr.getBoundingClientRect();
    if(rect.top<box.top+38||rect.bottom>box.bottom)$('scroll').scrollTop+=rect.top-box.top-box.height/2;
  }
  const link=(k,label,otherwise)=>btn('jump',label+'　'+(a[k]<0?otherwise:esc(plan()[k][a[k]].name)),'data-tab="'+k+'" data-index="'+a[k]+'"');
  const group=f.event==='被快感'?'ep':'peak';
  const intensity=group==='ep'?'強さ '+f.level+' / 7':'被快感 '+(f.triggerBand??'指定なし')+'・点滅基準 '+f.base+' → 共通強さ '+f.level;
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
  $('filter').value='all';pin=null;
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
      '<p>見本を押すと試着・解除。⠿ をドラッグするか ↑ ↓ で全案共通の表示順だけを変更できます。</p>';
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
    peakStrength(strength(k,j+1),state.triggerBand)===strength(k,i+1)).join('・')||'今回の対象外');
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
function conditionOptions(field,selected){
  if(field!=='state')return opts(named(fields[field][1]),selected);
  return Object.entries(conditionGroups).map(([label,values])=>{
    const choices=Object.fromEntries(values.map(v=>[v,conditionLabel(field,v)]));
    return '<optgroup label="'+esc(label)+'">'+opts(choices,selected)+'</optgroup>';
  }).join('');
}
function condition([field,op,v],j){
  const def=fields[field][1],numeric=typeof def==='number';
  return '<div class="condition" data-j="'+j+'"><select data-key="field" aria-label="条件">'+opts(fieldOpts,field)+'</select>'+
    '<select data-key="op" aria-label="判定">'+opts(numeric?operations:field==='contains'?{'=':'含む','!=':'含まない'}:{'=':'一致','!=':'以外'},op)+'</select>'+
    (Array.isArray(def)?'<select data-key="value" aria-label="条件の値">'+conditionOptions(field,v)+'</select>':
      '<input data-key="value" '+(numeric?'type="number" min="0" max="'+def+'"':'placeholder="語を読点で区切る"')+' value="'+esc(v)+'">')+btn('delCond','×','title="条件を外す"')+'</div>';
}
function describe(r,html=true){
  const description=r.when.map(([k,o,v])=>fields[k][0]+(o==='='?' ':o==='!='?' ≠ ':o)+conditionLabel(k,v)).join(' ＋ ')||'常に一致';
  return html?esc(description):description;
}
function editRule(r){
  return '<div class="editBody"><div class="row"><input aria-label="ルール名" data-key="name" class="flex" value="'+esc(r.name)+'"><select data-key="out">'+opts(tab==='style'?styles:cry,r.out)+'</select></div>'+
    r.when.map(condition).join('')+'<div class="row">'+btn('addCond','＋ 条件を追加')+btn('copy','直下に複製','title="選択中のルールだけをすぐ下にコピーします。条件や順番を変更してください。"')+btn('delete','ルール削除')+'<div class="grow"></div>'+btn('expand','閉じる')+'</div></div>';
}
function editor(){
  document.querySelectorAll('nav button').forEach(el=>el.classList.toggle('active',el.dataset.tab===tab));
  if(tab==='palette'){
    const scroll=['bank','buckets'].map(c=>$('editor').querySelector('.'+c)?.scrollTop??0);
    $('editor').innerHTML=palette();
    $('editor').querySelectorAll('.bank,.buckets').forEach((el,i)=>el.scrollTop=scroll[i]);
    mountThumbs();
  }else{
    $('intro').innerHTML=(tab==='style'?'色や装飾を決めます。未採用の枠は飛ばし、一致しなければ強さの配置を使います。':'叫び・ふにゃなど線の形を決めます。一致しなければ通常の台詞・思考です。')+
      '<p>上から全条件を満たした最初のルールが有効です。名前で編集、⠿ で移動、件数で絞り込み。複製は同じルールを直下に追加します。</p>'+
      '<p>「台詞の条件」でイキ地獄や快楽渇望などを選べます。一覧は各台詞の登録先すべて、一連再生は今回の抽選に使った条件で判定します。</p>'+
      '<div class="row">'+btn('add','＋ 先頭にルールを追加')+btn('allOn','全て有効')+btn('allOff','全て無効')+'</div>';
    $('editor').innerHTML=plan()[tab].map((r,i)=>
    '<div class="rule '+(r.enabled?'':'off')+'" data-group="'+tab+'" data-i="'+i+'"><div class="ruleHead">'+handle+
      '<input type="checkbox" aria-label="使用" data-key="enabled" '+(r.enabled?'checked':'')+'>'+
      btn('expand',esc((i+1)+'. '+r.name),'class="label" title="'+esc(r.name)+'"')+chip(r.out,tab)+btn('pin','0','class="score" title="該当行を表示"')+moveButtons(i,plan()[tab].length)+'</div>'+
      (expanded===i?editRule(r):'<div class="ruleText" data-act="expand">'+describe(r)+'</div>')+'</div>').join('');
  }
  mark();
}
function mark(){
  const r=results.find(o=>o.r.id===selected);if(!r)return;
  document.querySelectorAll('#editor [data-style]').forEach(el=>el.classList.toggle('hit',el.dataset.style===($('try').value||r.a.bubble)));
  if(tab==='palette')return;
  const totals=Array(plan()[tab].length).fill(0);
  for(const x of results)if(x.a[tab]>=0)totals[x.a[tab]]++;
  document.querySelectorAll('#editor .rule').forEach((el,i)=>{
    el.querySelector('.score').textContent=totals[i];el.classList.toggle('hit',i===r.a[tab]);
  });
}
function jump(k,i=null){
  tab=k;expanded=i;editor();$('editor').scrollTop=0;
  if(i!=null)$('editor').querySelector('[data-i="'+i+'"]')?.scrollIntoView({block:'nearest'});
}
document.querySelector('nav').onclick=e=>{if(e.target.dataset.tab)jump(e.target.dataset.tab)};
$('detail').onclick=e=>{
  const {index,tab:k}=e.target.dataset;
  if(!k)return;
  if(+index>=0)return jump(k,+index);
  if(k==='contour')return jump(k);
  const {f,a}=results.find(o=>o.r.id===selected);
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
  before();const list=plan()[k],open=list[expanded];
  list.splice(to,0,...list.splice(i,1));pin=null;
  if(k===tab)expanded=open?list.indexOf(open):null;
  changed();
}
for(const k of ['intro','editor'])$(k).onclick=e=>{
  const action=e.target.closest('[data-act]')?.dataset.act;
  if(!action)return;
  const el=e.target.closest('[data-i]'),i=Number(el?.dataset.i),list=plan()[tab];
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
  if(action==='expand'){expanded=expanded===i?null:i;editor();return}
  if(action==='up'||action==='down'){move(el.dataset.group,i,i+(action==='up'?-1:1));return}
  if(action==='use'||action==='rank'){paletteMode=action;jump('palette');return}
  if(action==='pin'){clearFilters();pin={tab,i};renderRows(true);return}
  before();pin=null;
  switch(action){
    case 'add':
      list.unshift({name:'新しいルール',enabled:true,out:tab==='style'?'honey':'loose',when:[['contains','=','']]});
      expanded=0;$('editor').scrollTop=0;break;
    case 'copy':list.splice(i+1,0,structuredClone(list[i]));expanded=i+1;break;
    case 'delete':list.splice(i,1);expanded=null;break;
    case 'delCond':list[i].when.splice(+e.target.closest('[data-j]').dataset.j,1);break;
    case 'addCond':list[i].when.push(['event','=','被快感']);break;
    case 'allOff':case 'allOn':for(const r of list)r.enabled=action==='allOn';break;
  }
  changed();
};
const pane=$('editor');
pane.onfocusin=()=>editTarget=null;
pane.oninput=e=>{
  const t=e.target,{rank,key:k}=t.dataset;
  if(!rank&&!k)return;
  if(editTarget!==t||t.type==='checkbox'||t.tagName==='SELECT')before();
  editTarget=t;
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
    }else if(k==='op')test[1]=t.value;
    else if(t.type==='number'){
      if(t.value==='')return;
      test[2]=Math.max(0,Math.min(+t.max,Math.round(+t.value)));t.value=test[2];
    }else test[2]=t.value;
  }
  if(k==='name')t.closest('.rule').querySelector('.label').textContent=(+t.closest('.rule').dataset.i+1)+'. '+t.value;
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
  return breakdown(results,side==='b'?base():plan(),side);
}
function renderCatalog(){
  const groups=catalogGroups(),side=$('side').value;
  $('catalogTitle').textContent='編集中　'+plan().name+'　／　比較　'+base().name+'　｜　元の被快感 '+(state.triggerBand??'指定なし')+'　仮の状態 '+scene();
  $('caption').textContent=side==='source'?'本体の発生条件ごとに全'+data.length+'件を分類。台詞を押すと比較に戻ります。':
    '全'+data.length+'件を最初に採用されたルール別に表示。単独一致は優先順や有効・無効を無視した件数です。台詞を押すと比較に戻ります。';
  $('expandAll').textContent='すべて開く';
  $('groupList').innerHTML=groups.map(({name,items,rule,index,matches})=>
    '<details><summary>'+esc(name)+(rule?'　'+chip(rule.out)+(rule.enabled?'':'　無効'):'')+
    '　'+items.length+'件'+(rule?'　<small>単独一致 '+matches+'件</small>':'')+'</summary>'+
    (rule?'<p>'+describe(rule)+(side==='a'?btn('editRule','この条件を編集','data-index="'+index+'"'):'')+'</p>':'')+
    items.map(({r,f,a,b})=>'<button data-row="'+r.id+'"><span><small>'+esc(summary(r,f))+' ・ 強さ '+f.level+' ・ L'+r.row+'</small><br>'+esc(r.text)+'</span>'+
      '<span>前回　'+previous(r)+'<br>編集　'+cry[a.cry]+'<br>比較　'+cry[b.cry]+'</span></button>').join('')+'</details>').join('');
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
    clearFilters();$('try').value='';renderRows();selectLine(+t.dataset.row);
  }else jump('contour',+t.dataset.index);
};
$('groupCsv').onclick=()=>{
  const csv=[['分類','条件','本体の発生条件','行','台詞','種類','共通強さ','前回','編集中 '+plan().name,'採用条件','比較 '+base().name,'採用条件','元の被快感','仮の状態']];
  for(const {name,rule,items} of catalogGroups())for(const {r,f,a,b} of items)csv.push([
    name,rule?describe(rule,false):'',sourceGroup({r}),r.row,r.text,f.mode,f.level,previous(r),
    cry[a.cry],plan().contour[a.contour]?.name??'',cry[b.cry],base().contour[b.contour]?.name??'',state.triggerBand??'',scene()]);
  saveCsv('条件別の台詞一覧.csv',csv);
};
syncPlans();recalc();editor();setup();
