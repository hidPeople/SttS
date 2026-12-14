// The move selects the sound. The actor and attack attribute select only the visual.
const slimeSounds={
  impact:['mucus',3],splat:['mucus',0],body:['mucus',1],acid:['mucus',2],
  fizz:['aphrodisiacMucus',0],sweet:['aphrodisiacMucus',1],thick:['aphrodisiacMucus',2],
  magic:['aphrodisiacMucus',3],squeeze:['epDrops',1]
};
const sharedMoves=[
  {id:'jump',title:'飛びつき',first:'impact',kind:'hp',art:'strike'},
  {id:'mucus',title:'粘液',first:'fizz',art:'mucus'},
  {id:'cling',title:'まとわりつき'},
  {id:'jiggle',title:'蠢き',first:'body'},
  {id:'ooze',title:'酸性粘液',first:'acid',kind:'hp',art:'love',amount:3},
  {id:'parasite',title:'寄生 V・A',first:'squeeze'},
  {id:'intrusion',title:'侵入 V・A',first:'sweet'}
];
const colonyMoves=[
  {id:'cover',title:'覆いかぶさる（成功）',first:'impact',second:'splat',delay:0,volume:100,art:'mucus'},
  {id:'fail',title:'覆いかぶさる（失敗）',first:'magic',kind:'miss'},
  {id:'dual',title:'両穴寄生',first:'squeeze',second:'squeeze',delay:95,volume:46},
  {id:'sea',title:'酸性粘液の海',first:'fizz',second:'acid',delay:75,volume:85,art:'love',kind:'hp',amount:10}
];
const actorNames={slime:'スライム',aphrodisiacSlime:'媚毒スライム',slimeColony:'スライム群生体'};
const tuning=Object.fromEntries(colonyMoves.filter(m=>m.second).map(m=>[m.id,{delay:m.delay,volume:m.volume}]));
let actor='slime',cling='',selectedMove='jump';
const soundName=key=>{
  if(!key)return '未決定';
  const [id,j]=slimeSounds[key];
  return byId[id].takes[j].title;
};
function availableMoves(){
  const pink=actor==='aphrodisiacSlime';
  const moves=sharedMoves.map(m=>{
    if(m.id==='cling')return {...m,first:cling};
    if(pink && m.id==='mucus')return {...m,art:'aphrodisiacMucus'};
    if(pink && m.id==='ooze')return {...m,title:'媚毒粘液',first:'thick'};
    return m;
  });
  return [...moves.map(m=>({...m,actor})),...colonyMoves.map(m=>({...m,...tuning[m.id],actor:'slimeColony'}))];
}
function describeMove(m){
  return soundName(m.first)+(m.second?' ＋ '+soundName(m.second):'');
}
function prepareMove(m){
  const names=[preview.actorSheet(m.actor)];
  if(m.art)names.push(...preview.assets(m.art));
  return loadSheets(names);
}
function clearMove(){
  if(!$('moveCanvas'))return;
  all('[data-move].lit').forEach(b=>b.classList.remove('lit'));
  const m=availableMoves().find(x=>x.id===selectedMove),canvas=$('moveCanvas');
  const key=serial;
  prepareMove(m).then(()=>{
    if(canvas.isConnected && key===serial && !document.querySelector('[data-move].lit'))
      preview.moveFrame(m.actor,m.kind||'ep',m.art,m.amount||1,sheets)(canvas.getContext('2d'),-1);
  }).catch(e=>{if(key===serial){$('err').hidden=false;$('err').textContent=e.message}});
}
function animateMove(m,anchor,speed){
  const key=serial,canvas=$('moveCanvas'),brush=canvas.getContext('2d');
  const paint=preview.moveFrame(m.actor,m.kind||'ep',m.art,m.amount||1,sheets);
  const button=$('move-'+m.id);
  let started=false;
  function frame(){
    if(key!==serial || !canvas.isConnected)return;
    const ms=(ctx.currentTime-anchor)*speed*1000;
    if(ms>=0){
      if(!started){
        started=true;
        selectMove(m.id);
        button.classList.add('lit');
      }
      paint(brush,ms);
      if(ms>=1120){button.classList.remove('lit');return}
    }
    requestAnimationFrame(frame);
  }
  frame();
}
function moveEvents(m,at=0,speed=1){
  const sounds=describeMove(m);
  return [m.first,m.second].flatMap((name,i)=>{
    if(!name)return [];
    const [id,j]=slimeSounds[name];
    return [[(at+(i?m.delay:0))/speed,id,j,0,1,i?m.volume/100:1,false,{...m,sounds,layer:i}]];
  });
}
function playMoves(ids){
  const list=availableMoves().filter(m=>ids.includes(m.id)&&m.first);
  if(list.length)run(list.flatMap((m,i)=>moveEvents(m,i*1290,Number($('rate').value))));
}
function moveLine(m){
  return '<button class="moveLine" id="move-'+m.id+'" data-move="'+m.id+'"><span>'+icon(m.first?'play':'hand')+m.title+'</span><small>'+describeMove(m)+'</small></button>';
}
function selectMove(id){
  selectedMove=id;
  const m=availableMoves().find(v=>v.id===id);
  all('[data-move]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.move===id));
  $('moveName').textContent=actorNames[m.actor]+' ／ '+m.title;
  $('moveSounds').textContent=describeMove(m);
  $('retryMove').disabled=!m.first;
  const box=$('tune');
  if(m.id==='cling'){
    box.innerHTML='<label>仮の割り当て <select id="clingSound"><option value="">未決定（無音）</option>'+Object.keys(slimeSounds).map(k=>'<option value="'+k+'">'+soundName(k)+'</option>').join('')+'</select></label><p class="hint">通常種と媚毒種の両方で試せます。再読み込みで未決定に戻ります。</p>';
    $('clingSound').value=cling;
    $('clingSound').onchange=e=>{
      cling=e.target.value;
      $('move-cling').outerHTML=moveLine({...m,first:cling});
      stopPlayback();selectMove(id);
      if(cling)playMoves([id]);
    };
    return;
  }
  if(!m.second){
    box.innerHTML='<p class="hint">'+(m.kind==='miss'?'失敗時は着弾なし。音だけを再生します。':m.art?'効果音は技ごとに指定。表示は攻撃属性に合わせています。':'この技は敵の動きに合わせて試聴できます。')+'</p>';
    return;
  }
  const knobs=[['delay','2音目の遅れ',200,'ms'],['volume','2音目の音量',100,'%']];
  box.innerHTML=knobs.map(([key,label,max,unit])=>'<label>'+label+'<input type="range" min="0" max="'+max+'" value="'+m[key]+'" id="adjust-'+key+'"><output id="read-'+key+'">'+m[key]+unit+'</output></label>').join('')+'<div class="flex between"><small>変更は次の試聴から反映</small><button class="btn" id="resetMix">初期値に戻す</button></div>';
  for(const [key,,,unit] of knobs)$('adjust-'+key).oninput=e=>{
    tuning[id][key]=Number(e.target.value);
    $('read-'+key).textContent=e.target.value+unit;
  };
  $('resetMix').onclick=()=>{
    const {delay,volume}=colonyMoves.find(m=>m.id===id);
    tuning[id]={delay,volume};selectMove(id);playMoves([id]);
  };
}
function renderMoves(){
  $('fxGrid').className='fxGrid moves';
  $('fxOptions').innerHTML='<span class="hint">通常種を切り替え</span>'+['slime','aphrodisiacSlime'].map(k=>'<button class="btn" data-actor="'+k+'" aria-pressed="'+(k===actor)+'">'+actorNames[k]+'</button>').join('');
  const moves=availableMoves();
  const list=(key,title,group)=>'<div class="fxBox moveList"><div class="bar flex between"><h2>'+title+'</h2><button class="btn" data-all="'+key+'">'+icon('play')+'順に再生</button></div>'+group.map(moveLine).join('')+'</div>';
  $('fxGrid').innerHTML='<div class="moveCol">'+list('normal',actorNames[actor],moves.filter(m=>m.actor===actor))+list('colony','スライム群生体・専用技',moves.filter(m=>m.actor!==actor))+'</div>'+
    '<div class="fxBox movePreview"><div class="bar flex between"><h2 id="moveName"></h2></div><canvas id="moveCanvas" width="1024" height="368"></canvas><div class="flex between soundtrack"><b id="moveSounds"></b><button id="retryMove" class="btn dark">'+icon('play')+'もう一度</button></div><div id="tune"></div></div>';
  $('fxNote').textContent='通常種は酸性粘液と媚毒粘液だけ音を変更。群生体の二重再生は技ごとに調整できます。未決定の技は順に再生するときに飛ばします。';
  selectMove(selectedMove);
  clearMove();
  all('[data-actor]').forEach(b=>b.onclick=()=>{
    stopPlayback();actor=b.dataset.actor;
    if(colonyMoves.some(m=>m.id===selectedMove))selectedMove='ooze';
    renderMoves();
  });
  $('retryMove').onclick=()=>playMoves([selectedMove]);
  all('[data-all]').forEach(b=>b.onclick=()=>playMoves((b.dataset.all==='normal'?sharedMoves:colonyMoves).map(m=>m.id)));
}
$('fxGrid').addEventListener('click',event=>{
  const b=event.target.closest('[data-move]');
  if(!b)return;
  const id=b.dataset.move;
  selectMove(id);
  if(id==='cling'&&!cling){stopPlayback();$('clingSound').focus()}
  else playMoves([id]);
});
