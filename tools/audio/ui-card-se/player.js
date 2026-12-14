'use strict';
const {families,rows,turnVariants,battleFamilies,battleIds,polished}=session;
const extraUses=[
  ['tips','Tips表示','hover',3,'Tipsを表示','カードの効果を確認できます。',120],
  ['log','戦闘ログ','open',1,'戦闘ログをアクティブにする','ログをさかのぼれます',260],
  ['backlog','バックログ','open',1,'バックログを開く','メッセージログ',260]
];
for(const [id,label,original,j] of extraUses){
  const takes=[];
  const source=rows.find(row=>row.id===original);
  takes[j]=(source.original||source.takes)[j];
  rows.push({id,label,takes});
}
const use=rows.find(r=>r.id==='use').takes;
rows.push({id:'crescent',label:'三日月斬り',takes:[,,use[2]]},{id:'enemySlash',label:'敵の斬撃',takes:[,,,use[3]]});
const turnOrder=[4,5,6,7,0,1];
const code=(j,id)=>id==='sigil'?String.fromCharCode(65+j):j<families.length?families[j][0]:turnVariants[j-families.length][0];
const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const icons={
  play:'M6 4L20 12L6 20Z',stop:'M5 5H19V19H5Z',
  speaker:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
  star:'M12 2L15 8.5L22 9.4L17 14.4L18.2 21.6L12 18.1L5.8 21.6L7 14.4L2 9.4L9 8.5Z',
  cursor:'M4 3L20 11L13 13L11 20ZM14 14L20 20',
  card:'M8 4H21V21H8ZM5 18L2 5L5 4M14.5 8L18 12.5L14.5 17L11 12.5Z',
  hand:'M8 13V4a1.6 1.6 0 0 1 3.2 0v6V3a1.6 1.6 0 0 1 3.2 0v7-5a1.6 1.6 0 0 1 3.2 0v6-3a1.6 1.6 0 0 1 3.2 0v6q0 8-7 8H12q-3 0-5-3L2 12q0-3 3-1l3 3',
  A:'M4 20L8 19L21 6L18 3L5 16ZM5 16L8 19M14 7L17 10M10 22H20',
  B:'M11 2C0 0-2 21 11 21C24 23 26 4 11 2ZM10 6C2 5 4 19 12 18C22 17 19 7 10 6ZM11 10C7 9 8 15 12 14C16 14 15 11 11 10Z',
  C:'M2 9L7 3H17L22 9L12 22ZM2 9H22M7 3L12 22L17 3M8 9L12 3L16 9',
  D:'M12 2C10 6 4 11 4 14A8 8 0 0 0 20 14C20 11 14 6 12 2ZM8 14Q8 18 12 18',
  down:'M12 3V16M6 10L12 16L18 10M3 17V21H21V17',
  shield:'M12 2L21 6Q21 18 12 22Q3 18 3 6ZM12 6V17',
  flash:'M15 2L4 14H11L9 22L20 9H13Z',
  moon:'M13 2A10 10 0 1 0 22 15A9 9 0 0 1 13 2Z'
};
function icon(key,cls=''){
  return '<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'" fill="'+(['play','stop'].includes(key)?'currentColor':'inherit')+'"/></svg>';
}
all('[data-icon]').forEach(el=>el.replaceWith(document.createRange().createContextualFragment(icon(el.dataset.icon))));
for(const {id,base} of session.waterPlan){
  if(id!==base)rows.find(r=>r.id===id).label+='（新作）';
}
const byId=Object.fromEntries(rows.map(row=>[row.id,row]));
const storageKey='stts.sound-lab.01';
const picks={};
try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
  for(const {id,takes} of rows)if(Number.isInteger(saved[id]) && takes[saved[id]])picks[id]=saved[id];
}catch{}
let tab='ui', selected='hover';
const demoMode=()=>tab==='demo';
const editions={
  latest:{ids:['turnStart','queueCard','unqueueCard']},
  applied:{ids:['windChime','sandBubble','steelBlend'],shield:'steelBlend'},
  recent:{ids:['glints','breeze','steelBlend'],shield:'steelBlend'},
  prior:{ids:['healingTone','wind','steelSweep'],shield:'steelSweep'},
  first:{ids:['restore','dissolve','armor','parry','fracture'],shield:'armor'},
};
const references={windChime:['restore',0],sandBubble:['breeze',1],glints:['restore',0],breeze:['wind',1],steelBlend:['steelSweep',1]};
let edition='latest';
const visibleRows=()=>tab==='water'?waterRowsShown().map(({id})=>byId[id]):tab==='encounter'?editions[edition].ids.map(id=>byId[id]):tab==='battle'?battleIds.map(id=>byId[id]):tab==='ui'?rows.slice(0,5):rows.slice(5,11);
const tone=j=>j<4?code(j).toLowerCase():turnVariants[j-4][5];
const chosen=()=>rows.filter(row=>row.id in picks);
const mp3=id=>byId[id].takes[picks[id]];

// Schedule groups using the audio clock. Only the visual feedback uses JS timers.
let ctx,master,serial=0,touring=false;
const buffers=new Map(),sources=new Set(),timers=new Set();
function unlock(){
  if(!ctx){
    ctx=new AudioContext({latencyHint:'interactive'});
    master=ctx.createGain();
    master.connect(ctx.destination);
    master.gain.value=$('volume').value/100;
  }
  return ctx.state==='running'?Promise.resolve():ctx.resume();
}
function load(take){
  if(!buffers.has(take.name)){
    const bin=atob(take.src.split(',')[1]);
    const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
    buffers.set(take.name,ctx.decodeAudioData(bytes.buffer).catch(e=>{buffers.delete(take.name);throw e}));
  }
  return buffers.get(take.name);
}
function after(delay,fn){
  const key=setTimeout(()=>{timers.delete(key);fn()},Math.max(0,delay));
  timers.add(key);
}
function mark(text,active){
  $('now').textContent=text;
  $('now').parentElement.classList.toggle('active',active);
}
function stopPlayback(){
  serial++;
  $('reflect')?.getAnimations({subtree:true}).forEach(a=>a.cancel());
  touring=false;
  for(const t of timers)clearTimeout(t);
  timers.clear();
  for(const source of sources)source.stop();
  sources.clear();
  all('.sheet').forEach(el=>el.style.opacity=0);
  all('.fxView.lit .cue').forEach(el=>el.innerHTML=icon('play')+'もう一度聴く');
  all('.inking').forEach(el=>el.classList.remove('inking'));
  all('.playing,.lit').forEach(el=>el.classList.remove('playing','lit'));
  $('deck').getAnimations({subtree:true}).forEach(a=>a.cancel());
  resetArt();
  if(tab==='water')waterIdle.forEach(idle=>idle());
  if(tab==='effects' && sceneGroup==='moves')clearMove();
  mark('停止中',false);
}
function fail(e){
  stopPlayback();
  $('err').textContent='音声を再生できませんでした。Chrome または Edge でこのHTMLを開き直してください。 '+e.message;
  $('err').hidden=false;
}
async function run(events,tour=false){
  // Let short hover tails and overlapping card sounds finish in manual play.
  if(!demoMode() || touring || tour || $('modal').open)stopPlayback();
  $('err').hidden=true;
  const key=serial;
  touring=tour;
  const speed=Number($('rate').value);
  try{
    await unlock();
    const list=await Promise.all(events.map(async ([at,id,j,card,pitch=1,level=1,original=false,move])=>{
      const take=original==='previous'?byId[id].previous:(original?byId[id].original:byId[id].takes)[j];
      const [audio]=await Promise.all([take?load(take):null,move?prepareMove(move):tab==='effects'?prepareArt(id):null]);
      const lead=tab==='mix'?(session.attackTiming[id]||0)/speed:0;
      return {at:at+lead,lead,id,j,card,take,audio,speed:speed*pitch,level,original,move};
    }));
    if(key!==serial)return;
    const anchor=ctx.currentTime+.015;
    let end=0;
    for(const e of list){
      const {audio,at,take,id,j,level}=e;
      if(e.move){
        if(!e.move.waterId && !e.move.layer)animateMove(e.move,anchor+at/1000,speed);
      }else if(tab==='effects' && (!e.card || id!=='vanish'))playArt(id,anchor+at/1000,speed,j,e.original);
      if(tab==='mix' && attackById[id])playSheet(id,anchor+(at-e.lead)/1000,speed);
      if(audio){
        const node=ctx.createBufferSource();
        node.buffer=audio;
        node.playbackRate.value=e.speed;
        const gain=ctx.createGain();
        gain.gain.value=level;
        node.connect(gain).connect(master);
        sources.add(node);
        node.onended=()=>sources.delete(node);
        node.start(anchor+at/1000);
      }
      const ms=audio?audio.duration*1000/e.speed:100;
      end=Math.max(end,at+ms);
      after((anchor-ctx.currentTime)*1000+at,()=>{
        if(e.move){
          if(e.move.waterId)return animateWater(e.move,anchor+at/1000,speed,j,ms);
          mark(e.move.title+'　'+e.move.sounds,true);
          return;
        }
        if(tab==='encounter'){
          const sample=$('adopted-'+id+'-'+j);
          if(sample && (!$('take-'+id+'-'+j) || e.card==='adopted')){
            mark(sample.dataset.label+'　'+take.title,true);
            sample.classList.add('lit');
            after(ms,()=>sample.classList.remove('lit'));
            return;
          }
          const ref=$('ref-'+id+'-'+j);
          if(id===editions[edition].shield || (ref && id==='steelSweep'))reflectShield(e.speed);
          if(ref){
            mark('比較用　'+take.title,true);
            ref.classList.add('lit');
            after(ms,()=>ref.classList.remove('lit'));
            return;
          }
        }
        if(tab==='battle' && polished[id]===j){
          const version=e.original==='previous'?'old':'new';
          const btn=$('pair-'+id+'-'+version);
          mark(take.title+'　'+(version==='old'?'旧版':'調整後'),true);
          btn.classList.add('lit');
          after(Math.max(ms,170),()=>btn.classList.remove('lit'));
          return;
        }
        const suffix=(tab==='mix'||tab==='effects') && byId[id].original?(e.original?'元　':'調整後　'):'';
        mark(byId[id].label+'　'+suffix+(take?code(j,id)+' · '+take.title:'未選択 / 無音'),!!take);
        if(demoMode())motion(id,e.card);
        else{
          if(tab==='mix' && byId[id].original)lightCue(id,j,e.original);
          if(tab==='effects' && (e.original || (id==='vanish' && e.card)))return;
          if(tab==='round')repaint(id,j,e.speed);
          const el=$('take-'+id+'-'+j);
          if(!el)return;
          el.style.setProperty('--ms',ms+'ms');
          el.classList.add('playing');
          after(Math.max(ms,170),()=>el.classList.remove('playing'));
        }
      });
    }
    after(end+100,()=>{touring=false;$('now').parentElement.classList.remove('active')});
  }catch(e){if(key===serial)fail(e)}
}
$('volume').oninput=()=>{
  const v=Number($('volume').value);
  $('amount').textContent=v+'%';
  if(master)master.gain.setTargetAtTime(v/100,ctx.currentTime,.008);
};
$('stop').onclick=stopPlayback;
$('rate').onchange=stopPlayback;

function wave(values){
  return '<svg aria-hidden="true" viewBox="0 0 168 100" preserveAspectRatio="none">'+values.map((v,i)=>{
    const h=Math.max(4,v);
    return '<rect x="'+(3*i)+'" y="'+(50-h/2)+'" width="2" height="'+h+'" rx="1"/>';
  }).join('')+'</svg>';
}
function choose(id){
  selected=id;
  all('.row-label').forEach(el=>el.classList.toggle('current',el.dataset.row===id));
}
function favorite(id,j){
  if(picks[id]===j)delete picks[id];
  else picks[id]=j;
  try{localStorage.setItem(storageKey,JSON.stringify(picks))}catch{}
  updateStars();
}
function updateStars(){
  $('count').textContent=chosen().length+'/'+rows.length;
  all('.star').forEach(el=>{
    const yes=picks[el.dataset.id]===Number(el.dataset.index);
    el.setAttribute('aria-pressed',yes);
    el.parentElement.classList.toggle('marked',yes);
  });
}
function cellHtml({id,label},t,j,note='',before=''){
  const name=label+' '+code(j,id)+' '+t.title;
  const attrs=' data-id="'+id+'" data-index="'+j+'"';
  return '<div class="cell '+tone(j)+'"><button class="take" id="take-'+id+'-'+j+'"'+attrs+' aria-label="'+name+'を再生"><span class="play">'+icon('play')+'</span><span class="track"><span class="caption">'+t.title+'<small>'+t.ms+'ms</small></span><span class="bars">'+wave(t.wave)+'</span></span></button>'+before+'<button class="star"'+attrs+' aria-label="'+name+'を候補にする" title="候補にする / 解除">'+icon('star')+'</button>'+(note?'<span class="hint">'+note+'</span>':'')+'</div>';
}
function paintButton(j,index){
  const paths=['M14 12 Q85 10 139 12','M141 21 Q74 19 10 22','M12 30 Q80 29 138 31','M143 39 Q86 41 15 39'];
  const ink=cls=>'<g class="'+cls+'">'+paths.map((d,i)=>'<path pathLength="1" d="'+d+'" style="--delay:calc(var(--pass) * '+i+')"/>').join('')+'</g>';
  return '<button class="paint" id="fx-end-'+j+'" data-id="end" data-index="'+j+'" aria-label="'+code(j)+'のターン終了を試聴"><span class="lab">'+(index+1)+' / '+(j<4?'元の':'')+code(j)+'</span><svg aria-hidden="true" viewBox="0 0 150 52">'+ink('coat')+ink('wipe')+'</svg><b>End Turn</b></button>';
}
function renderRound(){
  const row=byId.end;
  $('trials').innerHTML=turnOrder.map((j,index)=>{
    const note=j<4?['元のA。紙を強く擦り、最後に弾く。','元のB。短く木印を押す。'][j]:turnVariants[j-4][4];
    return '<div class="trial">'+paintButton(j,index)+cellHtml(row,row.takes[j],j,note)+'</div>';
  }).join('');
  $('specials').innerHTML=extraUses.map(([id,label,original,j,prompt,sample])=>{
    const take=byId[id].takes[j];
    const preview='<button id="fx-'+id+'" data-id="'+id+'" data-index="'+j+'" class="preview"><span class="prompt">'+icon('play')+' '+prompt+'</span><span class="mock">'+sample+'</span></button>';
    return '<div class="scene">'+preview+cellHtml(byId[id],{...take,title:code(j)+' · '+take.title},j)+'</div>';
  }).join('');
  updateStars();
}
function repaint(id,j,speed){
  const fx=$(id==='end'?'fx-end-'+j:'fx-'+id);
  if(!fx)return;
  const duration=(id==='end'?250:extraUses.find(u=>u[0]===id)[6])/speed;
  fx.style.setProperty('--pass',duration/4+'ms');
  fx.style.setProperty('--repaint',duration+'ms');
  fx.classList.add('inking');
  after(id==='end'?duration+470:duration+900,()=>fx.classList.remove('inking'));
}
$('round').onclick=e=>{
  const el=e.target.closest('button[data-id]');
  if(!el)return;
  const {id,index}=el.dataset;
  if(el.classList.contains('star'))favorite(id,Number(index));
  else run([[0,id,Number(index)]]);
};
$('originals').onclick=()=>run([0,4,5,1,6,7].map((j,i)=>[i*830,'end',j]));
$('newTakes').onclick=()=>run(turnOrder.slice(0,4).map((j,i)=>[i*830,'end',j]));
$('pairs').innerHTML=Object.entries(polished).map(([id,j])=>{
  const buttons=[['old','旧版'],['new','調整後'],['both','旧 → 新']].map(([kind,text])=>
    '<button class="pill '+(kind==='old'?'b':'c')+'" id="pair-'+id+'-'+kind+'" data-pair="'+id+'" data-version="'+kind+'">'+icon('play')+text+'</button>');
  return '<div class="flex"><strong>'+byId[id].takes[j].title+'</strong>'+buttons.join('')+'</div>';
}).join('');
$('pairs').onclick=e=>{
  const btn=e.target.closest('[data-pair]');
  if(!btn)return;
  const {pair:id,version}=btn.dataset,j=polished[id];
  const previous=[0,id,j,0,1,1,'previous'];
  const gap=byId[id].previous.ms/Number($('rate').value)+320;
  if(version==='both')run([previous,[gap,id,j]]);
  else run([version==='old'?previous:[0,id,j]]);
};
function render(){
  const battle=tab==='battle';
  const tips={buff:'集中など',debuff:'弱体化したとき',cleanse:'効果が解けるとき',guard:'防御を固める',shatter:'盾が砕ける',heal:'体力が戻る',hover:'カーソルを合わせる',ok:'選択を確定',back:'ひとつ前に戻る',open:'設定画面へ',end:'End Turn',draw:'山札から手札へ',lift:'手札を持ち上げる',use:'移動の瞬間だけ',discard:'手札から離れる',vanish:'画面から消える',deny:'使えないとき'};
  let html='<div class="corner flex"><strong>用途 ／ 音の案</strong><span>横に聴き比べ</span></div>';
  for(const [letter,title,sub,symbol] of (battle?battleFamilies:families)){
    html+='<div class="head '+letter.toLowerCase()+'"><div class="flex"><span class="letter">'+letter+'</span><h2>'+title+'</h2></div><small>'+sub+'</small>'+icon(symbol||letter,'material')+'</div>';
  }
  for(const {id,label,takes} of visibleRows()){
    html+='<div class="row-label" data-row="'+id+'"><div><h3><button data-select="'+id+'">'+label+'</button></h3><span class="mini">'+tips[id]+'</span></div><button class="series" data-series="'+id+'" title="'+label+'の4案を再生">'+icon('play')+'A→D</button></div>';
    takes.slice(0,4).forEach((t,j)=>{html+=cellHtml({id,label},t,j)});
  }
  $('matrix').innerHTML=html;
  updateStars();
  choose(visibleRows()[0].id);
  const batches=battle?[['battle','音色ごとに6種類を再生']]:tab==='ui'?[['ui','UI操作を通して再生']]:[['draw','5枚ドロー'],['discard','5枚捨てる']];
  $('batch').innerHTML=batches.map(([id,title])=>'<strong>'+title+'</strong>'+families.map(([letter],j)=>'<button class="pill '+tone(j)+'" data-batch="'+id+'" data-index="'+j+'">'+icon('play')+letter+'</button>').join('')).join('');
}
const encounterNotes={
  turnStart:'オレンジの塗り直しに合わせて',
  queueCard:'次のカードを予約する',
  unqueueCard:'予約済みのカードを外す',
  windChime:'風で触れ合う管の響き',
  sandBubble:'前回Bの風に沈む泡を重ねる',
  glints:'同じ高さで弱く繰り返す',
  breeze:'前回と同じ風を短く',
  steelBlend:'銀の刃に鋼の擦過を重ねる',
  healingTone:'ひとつの音を長く響かせる',
  wind:'静かに風が立ち上がる',
  steelSweep:'金属を擦って2回響かせる',
  restore:'小さな輝きが長く残る',
  dissolve:'風に散る細かい砂',
  armor:'斜めの反射に合わせて2回',
  parry:'一撃を弾く金属音',
  fracture:'ガシャン・パリン・バキッ',
};
function reflectShield(speed){
  const shield=$('reflect'), slant=session.block.reflectionSlant;
  const skew=' skewX('+(-Math.atan(slant*shield.clientWidth/shield.clientHeight))+'rad)';
  const position=x=>'translateX('+(x*shield.clientWidth)+'px)'+skew;
  shield.firstChild.animate([
    {transform:position(-.35-slant/2),opacity:1},
    {transform:position(1.35+slant/2),opacity:1},
  ],{duration:session.block.gainDuration/(2*speed),iterations:2});
}
function renderEncounter(){
  const {shield:shieldId}=editions[edition];
  $('turnSequence').hidden=!!shieldId;
  $('blockSequence').hidden=!shieldId;
  $('shieldHint').textContent=edition==='applied'?'獲得は本体のCです。':'獲得はこのページの☆（未選択時はA）です。';
  all('[data-edition]').forEach(button=>{
    const active=edition===button.dataset.edition;
    button.classList.toggle('dark',active);
    button.setAttribute('aria-pressed',String(active));
  });
  $('adopted').innerHTML=session.adopted.map(({id,j,label},i)=>
    '<button class="'+tone(i%4)+'" id="adopted-'+id+'-'+j+'" data-ref="'+i+'" data-label="'+label+'"><span class="play">'+icon('play')+'</span><span>'+label+'<small>'+byId[id].takes[j].title+'</small></span></button>'
  ).join('');
  $('encounterGrid').innerHTML=visibleRows().map(row=>{
    const {id,label,takes}=row;
    const [ref,k]=references[id]??[];
    const original=ref?'<button class="pill c reference" id="ref-'+ref+'-'+k+'" data-reference="'+id+'">'+icon('play')+'元の「'+byId[ref].takes[k].title+'」</button>':'';
    const shield=id===editions[edition].shield?'<span id="reflect" data-cue="'+id+'" aria-hidden="true"><i></i></span>':'';
    const heading='<div class="row-label" data-row="'+id+'">'+shield+'<div><h3><button data-select="'+id+'">'+label+'</button></h3><span class="mini">'+encounterNotes[id]+'</span>'+original+'</div><button class="series" data-series="'+id+'" aria-label="'+label+'の3案を再生">'+icon('play')+'A→C</button></div>';
    return heading+takes.map((t,j)=>{
      const suffix=session.adopted.some(item=>item.id===id && item.j===j)?'（採用）':'';
      return cellHtml(row,{...t,title:code(j)+'　'+t.title+suffix},j);
    }).join('');
  }).join('');
  choose(visibleRows()[0].id);
  updateStars();
}
$('adopted').onclick=e=>{
  const button=e.target.closest('[data-ref]');
  if(!button)return;
  const {id,j,gain}=session.adopted[Number(button.dataset.ref)];
  run([[0,id,j,'adopted',1,gain]]);
};
all('[data-edition]').forEach(button=>button.onclick=()=>{
  edition=button.dataset.edition;
  switchTo('encounter');
});
$('turnSet').onclick=()=>{
  const {id,j,gain}=session.endTurn;
  playSeries([[id,j,gain],['turnStart',picks.turnStart??0]]);
};
$('queueSet').onclick=()=>playSeries([['queueCard',picks.queueCard??1],['unqueueCard',picks.unqueueCard??1]]);
$('shieldSet').onclick=()=>{
  const id=editions[edition].shield;
  const sequence=['blockGuard','blockBreak'].map(key=>{
    const sound=session.adopted.find(s=>s.key===key);
    return [sound.id,sound.j,sound.gain];
  });
  const gain=session.adopted.find(s=>s.key==='blockGain');
  const first=edition==='applied'?[gain.id,gain.j,gain.gain]:[id,picks[id]??0];
  playSeries([first,...sequence]);
};
function playSeries(entries){
  let next=0;
  const speed=Number($('rate').value);
  run(entries.map(([id,j,gain=1])=>{
    const at=next;
    next+=byId[id].takes[j].ms/speed+280;
    return [at,id,j,0,1,gain];
  }));
}
$('encounterGrid').onclick=$('matrix').onclick=e=>{
  const el=e.target.closest('button');
  if(!el)return;
  if(el.dataset.reference){
    const row=el.dataset.reference;
    choose(row);
    run([[0,...references[row]]]);
    return;
  }
  const {id,index,series,select}=el.dataset;
  choose(id||series||select);
  if(select)return;
  if(series && (tab==='battle'||tab==='encounter'))playSeries(byId[series].takes.map((_,j)=>[series,j]));
  else if(series)run(families.map((_,j)=>[j*680,series,j]));
  else if(el.classList.contains('star'))favorite(id,Number(index));
  else run([[0,id,Number(index)]]);
};
function group(id,j,ms=0,vary=false){
  return burst(id,j,ms,false,vary);
}
$('batch').onclick=e=>{
  const el=e.target.closest('button');
  if(!el)return;
  const id=el.dataset.batch,j=Number(el.dataset.index);
  if(id==='battle')playSeries(battleIds.map(key=>[key,j]));
  else if(id==='ui')run(['hover','open','ok','back','end'].map((key,i)=>[i*515,key,j]));
  else{choose(id);run(group(id,j))}
};
// The mock hand has no dependency on the game, its assets or its save data.
$('demoSource').innerHTML=families.map(([k,t],i)=>'<option value="'+i+'">'+k+'　'+t+'</option>').join('')+'<option value="mix">☆で選んだ候補</option>';
$('demoSource').onchange=stopPlayback;
const familyFor=id=>$('demoSource').value==='mix'?picks[id]:Number($('demoSource').value);
function action(id,at=0,card=2){
  const j=familyFor(id);
  return id==='draw'||id==='discard'?group(id,j,at,$('vary').checked):[[at,id,j,card]];
}
function motion(id,card){
  const el=$('ctl-'+id),paper=$('paper-'+card);
  if(el){
    el.classList.add('lit');
    after(240,()=>el.classList.remove('lit'));
  }
  if(!paper)return;
  if(id==='lift'||id==='deny'){
    paper.classList.add('lit');
    after(220,()=>paper.classList.remove('lit'));
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const normal={transform:'none',opacity:1};
  const animation={
    draw:[440,[{transform:'translate(-60px,50px) rotate(-10deg)',opacity:0},normal]],
    use:[390,[normal,{transform:'translateY(-52px) scale(.76)',opacity:0,offset:.62},normal]],
    discard:[490,[normal,{transform:'translate(70px,40px) rotate(17deg)',opacity:0,offset:.735},normal]],
    vanish:[580,[normal,{transform:'scale(.56)',opacity:0,offset:.724},normal]],
    deny:[180,[normal,{transform:'translateX(-7px)'},{transform:'translateX(6px)'},normal]]
  }[id];
  if(animation)paper.animate(animation[1],{duration:animation[0],easing:'ease-out'});
}
let lastHover=-Infinity;
function demoHover(id,card){
  const now=performance.now();
  if(now-lastHover<100)return;
  const cue=action(id,0,card);
  if(now-lastHover<245)cue[0][5]=.75;
  lastHover=now;
  run(cue);
}
function demoButton(host,id,label){
  const el=document.createElement('button');
  el.className='btn';
  el.id='ctl-'+id;
  el.textContent=label;
  el.onpointerenter=e=>{if(!touring && e.pointerType==='mouse')demoHover('hover')};
  el.onclick=()=>run(action(id));
  $(host).append(el);
}
for(const [id,title] of [['open','メニューを開く'],['ok','決定'],['back','戻る']])demoButton('menu',id,title);
for(const [id,title] of [['draw','5枚引く'],['discard','5枚捨てる'],['vanish','消滅・除外'],['deny','使用不可'],['end','End Turn']])demoButton('actions',id,title);
['ストライク','防御','準備','集中','三日月斬り'].forEach((title,i)=>{
  const el=document.createElement('button');
  el.id='paper-'+i;
  el.className='card '+['a','b','c','d','a'][i];
  el.innerHTML='<span class="face"><small>0'+(i+1)+'</small>'+icon(['flash','shield','card','C','moon'][i])+title+'</span>';
  el.onpointerenter=e=>{if(!touring && e.pointerType==='mouse')demoHover('lift',i)};
  el.onclick=()=>run(action('use',0,i));
  $('deck').append(el);
});
$('tour').onclick=()=>run([
  ['hover',0],['open',210],['ok',730],['back',1090],['draw',1520],['lift',2300,1],['lift',2490,2],
  ['use',2710],['deny',3220,3],['vanish',3630,1],['end',4280],['discard',4720]
].flatMap(args=>action(...args)),true);
function switchTo(next){
  stopPlayback();
  tab=next;
  $('water').hidden=tab!=='water';
  $('waterGrid').replaceChildren();
  waterIdle.clear();
  $('encounter').hidden=tab!=='encounter';
  $('encounterGrid').replaceChildren();
  $('effects').hidden=tab!=='effects';
  $('polish').hidden=tab!=='battle';
  $('fxGrid').replaceChildren();
  $('mix').hidden=tab!=='mix';
  $('round').hidden=tab!=='round';
  $('trials').replaceChildren();
  $('specials').replaceChildren();
  $('matrix').replaceChildren();
  $('compare').hidden=tab==='water'||tab==='encounter'||demoMode()||tab==='round'||tab==='mix'||tab==='effects';
  $('demo').hidden=!demoMode();
  all('.tab').forEach(el=>el.setAttribute('aria-selected',el.dataset.tab===tab));
  if(tab==='water'){
    renderWater();
    mark('スライムの水音　12用途・新旧96音',false);
  }else if(tab==='encounter'){
    renderEncounter();
    mark('▶ で試聴　☆ で候補に追加',false);
  }else if(tab==='effects'){
    renderEffects();
    mark('波形を押して試聴　☆で候補に追加',false);
  }else if(tab==='mix'){
    renderMix();
    mark('「元」と「調整後」で5回分を比較',false);
  }else if(tab==='round'){
    renderRound();
    mark('▶ で試聴　☆ で候補に追加',false);
  }else if(demoMode()){
    mark('ボタンやカードにカーソルを合わせて試聴',false);
    unlock().catch(fail);
  }else{
    render();
    mark('▶ で試聴　☆ で候補に追加',false);
  }
}
all('.tab').forEach(el=>el.onclick=()=>switchTo(el.dataset.tab));

function showPicks(){
  $('copy').hidden=true;
  $('notice').textContent='';
  $('picks').innerHTML=rows.map(({id,label})=>{
    const j=picks[id];
    if(j===undefined)return '<div class="pick"><span>'+label+'</span><span class="hint">未選択</span></div>';
    const t=mp3(id);
    return '<div class="pick"><span>'+label+'</span><button class="pill '+tone(j)+'" data-play="'+id+'">'+icon('play')+code(j,id)+'　'+t.title+'</button><a href="'+t.src+'" download="'+t.name+'">'+icon('down')+' MP3</a><button data-remove="'+id+'" aria-label="'+label+'の選択を解除">×</button></div>';
  }).join('');
  $('textBtn').disabled=$('listen').disabled=!chosen().length;
}
$('summary').onclick=$('saveLink').onclick=()=>{
  stopPlayback();
  showPicks();
  $('modal').showModal();
};
$('picks').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const {play,remove}=b.dataset;
  if(play)run([[0,play,picks[play]]]);
  if(remove){favorite(remove,picks[remove]);showPicks()}
};
$('close').onclick=()=>{stopPlayback();$('modal').close()};
$('listen').onclick=()=>{
  let at=0;
  const seq=chosen().map(({id})=>{
    const event=[at,id,picks[id]];
    at+=Math.max(710,mp3(id).ms+180)/Number($('rate').value);
    return event;
  });
  $('modal').close();
  run(seq);
};
$('modal').addEventListener('cancel',stopPlayback);
$('textBtn').onclick=async()=>{
  const text=chosen().map(({id,label})=>label+'　'+code(picks[id],id)+'（'+mp3(id).title+'）').join('\n');
  try{
    await navigator.clipboard.writeText(text);
    $('notice').textContent='候補一覧をコピーしました。';
  }catch{
    $('copy').hidden=false;
    $('copy').value=text;
    $('copy').select();
    $('notice').textContent='選択中の一覧を Ctrl+C でコピーできます。';
  }
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){stopPlayback();return}
  if(e.altKey||e.ctrlKey||e.metaKey||tab==='mix'||tab==='effects'||demoMode()||$('modal').open||e.target.matches('select,input,textarea'))return;
  if(tab==='round'){
    if(!e.repeat && /^[1-6]$/.test(e.key))run([[0,'end',turnOrder[Number(e.key)-1]]]);
    return;
  }
  if(tab==='water' && e.key==='0' && !e.repeat && waterPlans[selected].current.length)return playWater(selected,[-1]);
  if(/^[1-4]$/.test(e.key)){
    e.preventDefault();
    const j=Number(e.key)-1;
    if(!e.repeat && byId[selected].takes[j]){
      if(tab==='water')playWater(selected,[j]);else run([[0,selected,j]]);
    }
  }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault();
    const items=visibleRows(), n=items.indexOf(byId[selected])+(e.key==='ArrowUp'?-1:1);
    choose(items[(n+items.length)%items.length].id);
    document.querySelector('.row-label.current').scrollIntoView({block:'nearest'});
  }
});
/*MIX*/
switchTo('water');
