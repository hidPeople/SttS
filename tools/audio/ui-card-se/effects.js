// Keep the random layout steady for A/B comparisons. A new seed repositions the drops or hearts.
const fxGroups={
  peak:['epDrops','sigil'],moves:[],slimes:['mucus','aphrodisiacMucus'],
  hearts:['love','blackLove'],vanish:['vanish']
};
const descriptions={
  epDrops:'水を絞り出す音。EPバーが点滅する間に4か所から雫が垂れます。',
  sigil:'H は「沈む鼓動」の二拍をそのまま残し、後半を「淡い共鳴」の余韻に。',
  mucus:'スライム・スライム群生体の着弾。飛沫の細かさや粘りを比較できます。',
  aphrodisiacMucus:'媚毒スライムの着弾。水音に泡や魔法の響きを加えています。',
  love:'誘惑などの付与。ハートが複数出ても、音は一度だけ鳴ります。',
  blackLove:'連続絶頂系のHPダメージ。ハートが複数出ても、音は一度だけ鳴ります。',
  vanish:'「元」は前の音量。波形は6dB下げた案です。複数枚のときは2枚目以降も抑えます。'
};
const fxNotes={
  peak:'雫と淫紋をそれぞれ試聴してから「同時に再生」で重なりを確認できます。試聴していない場合は☆の候補、未選択なら雫 A と淫紋 H を使います。',
  slimes:'左右のA〜Dは個別の音です。スプライトは本体と同じ24fps。戦闘ボイスは含みません。',
  hearts:'本体のLove 5種、BlackLove 3種から表示します。「配置を変える」で組み合わせと移動方向を変更できます。',
  vanish:'「5枚・35ms間隔」はターン終了時、「5枚・同時」は一括除外時を想定した試聴です。カードの絵柄は見本用です。'
};
const lastChoice={};
let sceneGroup='peak', seed=7825, heartCount=3, vanishMode='35';
const assetsReady=new Map();
function prepareArt(id){return loadSheets(preview.assets(id))}
function loadSheets(names){
  return Promise.all(names.map(name=>{
    if(!assetsReady.has(name)){
      const image=new Image();
      image.src=session.sheets[name];
      sheets[name]=image;
      assetsReady.set(name,image.decode());
    }
    return assetsReady.get(name);
  }));
}
function fxSelection(id){return lastChoice[id]??picks[id]??(id==='sigil'?7:0)}
function updatePair(){
  if($('playPair'))$('playPair').innerHTML=icon('play')+'同時に再生　雫 '+code(fxSelection('epDrops'))+' ＋ 淫紋 '+code(fxSelection('sigil'),'sigil');
}
function fxSetup(id){
  const n=id==='vanish'?(vanishMode==='one'?1:5):heartCount;
  return preview.create(id,sheets,seed,n,vanishMode==='35'?35:0);
}
function idleFx(id){
  const canvas=$('stage-'+id);
  if(!canvas)return;
  prepareArt(id).then(()=>{
    if(canvas.isConnected && !canvas.closest('button').classList.contains('lit'))fxSetup(id)(canvas.getContext('2d'),-1);
  }).catch(fail);
}
function resetArt(){
  if(tab==='effects')fxGroups[sceneGroup].forEach(idleFx);
}
function playArt(id,anchor,speed,j,original){
  const reference=sceneGroup==='peak' && id==='blackLove' && j===0;
  const art=reference?'sigil':id;
  const canvas=$('stage-'+art);
  if(!canvas)return;
  const key=serial,el=canvas.parentElement,paint=fxSetup(art),brush=canvas.getContext('2d');
  const label=el.querySelector('.cue'),old=$('old-'+id+'-'+j);
  const update=()=>{
    if(key!==serial || !canvas.isConnected)return;
    const t=(ctx.currentTime-anchor)*speed*1000;
    if(t>=0){
      if(!el.classList.contains('lit')){
        el.classList.add('lit');
        label.textContent=(original?'元の音量　':'')+code(j,id)+'　'+byId[id].takes[j].title;
        if(original)old?.classList.add('lit');
        if(!reference)lastChoice[id]=j;
        updatePair();
      }
      if(t>=1190){
        el.classList.remove('lit');
        old?.classList.remove('lit');
        label.innerHTML=icon('play')+'もう一度聴く';
        paint(brush,-1);
        return;
      }
      paint(brush,t);
    }
    requestAnimationFrame(update);
  };
  update();
}
function fxEvents(id,j,at=0,original=false){
  if(id==='vanish' && vanishMode!=='one')return burst(id,j,at,original,false,vanishMode==='35'?35/Number($('rate').value):0);
  return [[at,id,j,0,1,1,original]];
}
function renderEffects(){
  const ids=fxGroups[sceneGroup];
  all('#fxGroups button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===sceneGroup));
  if(sceneGroup==='moves'){
    renderMoves();
    return;
  }
  $('fxGrid').classList.remove('moves');
  const shuffle='<button class="btn" id="shuffleFx">配置を変える</button>';
  const options={
    peak:shuffle+'<button class="btn dark" id="playPair"></button>',
    slimes:'<button class="btn" id="slimePair">通常 → 媚毒を聴く</button>',
    hearts:'<label>ハートの数<select id="heartAmount"><option value="1">1個</option><option value="2">2個</option><option value="3">3個</option></select></label>'+shuffle,
    vanish:'<label>消える枚数<select id="vanishAmount"><option value="one">1枚</option><option value="35">5枚・35ms間隔</option><option value="0">5枚・同時</option></select></label><button class="btn" id="oldNew">元 → 調整後を聴く</button>'
  };
  $('fxOptions').innerHTML=options[sceneGroup];
  $('fxGrid').classList.toggle('single',ids.length===1);
  $('fxGrid').innerHTML=ids.map(id=>{
    const row=byId[id];
    const blend=id==='sigil';
    const bar='<div class="bar flex between"><h2>'+row.label+'</h2><button class="btn" data-list="'+id+'">'+icon('play')+(blend?'沈む鼓動 → H':'A → D')+'</button></div>';
    const view='<button class="fxView" data-replay="'+id+'"><canvas id="stage-'+id+'" width="1024" height="368"></canvas><span class="cue">'+icon('play')+'試聴</span></button>';
    const cells=(blend?[7,4,5,6,0,1,2,3]:[0,1,2,3]).map(j=>{
      const t=row.takes[j];
      const old=id==='vanish'?'<button class="pill old" id="old-'+id+'-'+j+'" data-before="'+j+'">元</button>':'';
      const heading=blend&&j===4?'<div class="compareBase flex between"><b>前回の合成案</b><button class="pill c" data-list="sigilPrevious">E → G</button></div>':blend&&j===0?'<div class="compareBase flex between"><b>元の4案</b><button class="pill c" data-list="sigilOriginal">元の A → D</button></div>':'';
      return heading+cellHtml(row,{...t,title:code(j,id)+'　'+t.title},j,'',old);
    }).join('');
    return '<div class="fxBox">'+bar+'<p class="hint">'+descriptions[id]+'</p>'+view+cells+'</div>';
  }).join('');
  $('fxNote').textContent=fxNotes[sceneGroup];
  updatePair();
  updateStars();
  resetArt();
  if($('shuffleFx'))$('shuffleFx').onclick=()=>{seed=(seed+7141)>>>0;stopPlayback()};
  if($('playPair'))$('playPair').onclick=()=>run(ids.flatMap(id=>fxEvents(id,fxSelection(id))));
  if($('slimePair'))$('slimePair').onclick=()=>run(ids.flatMap((id,i)=>fxEvents(id,fxSelection(id),i*1100/Number($('rate').value))));
  if($('heartAmount')){
    $('heartAmount').value=String(heartCount);
    $('heartAmount').onchange=e=>{heartCount=Number(e.target.value);stopPlayback()};
  }
  if($('vanishAmount')){
    $('vanishAmount').value=vanishMode;
    $('vanishAmount').onchange=e=>{vanishMode=e.target.value;stopPlayback()};
    $('oldNew').onclick=()=>{
      const j=fxSelection('vanish');
      run([...fxEvents('vanish',j,0,true),...fxEvents('vanish',j,1400/Number($('rate').value))]);
    };
  }
}
$('fxGroups').onclick=e=>{
  const b=e.target.closest('[data-group]');
  if(b){stopPlayback();sceneGroup=b.dataset.group;renderEffects()}
};
$('fxGrid').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const {id,index,list,replay,before}=b.dataset;
  if(sceneGroup==='moves')return;
  if(list){
    const gap=1400/Number($('rate').value);
    if(list==='sigil')return run([...fxEvents('blackLove',0),...fxEvents('sigil',7,gap)]);
    const indices=list==='sigilPrevious'?[4,5,6]:[0,1,2,3];
    const key=list.startsWith('sigil')?'sigil':list;
    run(indices.flatMap((j,i)=>fxEvents(key,j,i*gap)));
  }
  else if(replay)run(fxEvents(replay,fxSelection(replay)));
  else if(before!==undefined)run(fxEvents('vanish',Number(before),0,true));
  else if(b.classList.contains('star')){
    favorite(id,Number(index));
    if(id in picks)lastChoice[id]=picks[id];
    updatePair();
  }else run(fxEvents(id,Number(index)));
};
