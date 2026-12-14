// Repeated cues can share the same audio files without giving each instance equal weight.
const intervals={hover:60,lift:60,draw:65,discard:35,vanish:35};
function burst(id,j,at=0,original=false,vary=false,gap=intervals[id]){
  const hover=id==='hover'||id==='lift';
  const events=[];
  for(let i=0;i<5;i++){
    const t=at+i*gap;
    if(hover && !original && i%2)continue;
    const pitch=vary ? 1+.018*(i-2) : 1;
    if(id==='vanish'){
      // Coincident identical samples sum coherently. Keep the original comparison below clipping.
      const gain=original?(gap===0 ? .44:1):i===0?1:gap===0 ? .11:.38;
      events.push([t,id,j,i,pitch,gain,original]);
      continue;
    }
    const base=hover?1:id==='draw' ? .83:.7;
    const level=original||i===0?base:base*(hover ? .75:id==='draw' ? .59:.44);
    events.push([t,id,j,i,pitch,level,original]);
  }
  return events;
}
const attackPlan=[
  ['strike','strike','ストライク','0・125・208ms','A は「引っかかり」を三打に。B は最後の一打に低い響きを足しました。'],
  ['crescent','slash','三日月斬り','光の軌跡','カード使用 C。弧が広がる5コマ目に高い音を合わせました。'],
  ['enemySlash','slice','敵の斬撃','水の弧','カード使用 D。斬撃の振り始めに音が立ち上がります。']
];
const attackById=Object.fromEntries(attackPlan.map(a=>[a[0],a]));
const sheets={};
for(const [,sheet] of attackPlan){
  const image=new Image();
  image.src=session.sheets[sheet];
  sheets[sheet]=image;
}
const repeatIds=Object.keys(intervals);
$('mixSource').innerHTML=families.map(([id,title],i)=>'<option value="'+i+'">'+id+'　'+title+'</option>').join('');
$('mixSource').onchange=stopPlayback;
function renderMix(){
  const head=families.map(([id,title],i)=>'<div class="head '+tone(i)+'"><b>'+id+'　'+title+'</b></div>').join('');
  const lines=repeatIds.map(id=>{
    const buttons=families.map(([letter],j)=>{
      const play=(old,label)=>'<button class="pill '+(old?'old':'')+'" data-repeat="'+id+'" data-original="'+old+'" data-index="'+j+'" id="cue-'+id+'-'+j+'-'+old+'" aria-label="'+byId[id].label+' '+letter+' '+label+'">'+icon('play')+label+'</button>';
      return '<div class="pair '+tone(j)+'">'+play(1,'元')+play(0,'調整後')+'</div>';
    }).join('');
    return '<div class="repeatRow"><div><b>'+byId[id].label+'</b><span class="hint">'+intervals[id]+'ms間隔　'+session.softLevels[id]+' dB</span></div>'+buttons+'</div>';
  }).join('');
  $('repeats').innerHTML='<div class="repeatRow"><div>操作 ／ 音の案</div>'+head+'</div>'+lines;
  $('attacks').innerHTML=attackPlan.map(([id,sheet,title,timing,note])=>{
    const cells=byId[id].takes.map((t,j)=>cellHtml(byId[id],{...t,title:code(j)+' · '+t.title},j)).join('');
    return '<div class="combat"><button id="target-'+id+'" data-attack="'+id+'" class="target"><span class="tag">'+title+'</span><span class="play">'+icon('play')+'</span><canvas width="200" height="200" class="sheet"></canvas><span class="ghost">'+timing+'</span></button>'+cells+'<p class="note">'+note+'</p></div>';
  }).join('');
  updateStars();
}
$('repeats').onclick=e=>{
  const b=e.target.closest('[data-repeat]');
  if(b)run(burst(b.dataset.repeat,Number(b.dataset.index),0,b.dataset.original==='1'));
};
$('mixPlay').onclick=()=>{
  const j=Number($('mixSource').value);
  run(repeatIds.flatMap((id,i)=>[...burst(id,j,i*1840,true),...burst(id,j,i*1840+920)]));
};
$('attacks').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const id=b.dataset.attack||b.dataset.id;
  const j=b.dataset.attack?(picks[id]??byId[id].takes.findIndex(Boolean)):Number(b.dataset.index);
  if(b.classList.contains('star'))favorite(id,j);
  else run([[0,id,j]]);
};
$('attacksPlay').onclick=()=>run([[0,'strike',0],[1050,'strike',1],[2100,'crescent',2],[3150,'enemySlash',3]]);
function slashAgainstShield(key){
  const {enemySlash,blockGap,sliceGain}=session.attackTiming;
  const shield=session.adopted.find(s=>s.key===key);
  run([[0,'enemySlash',3,0,1,sliceGain],
    [(enemySlash+blockGap)/Number($('rate').value),shield.id,shield.j,0,1,shield.gain]]);
}
$('sliceGuard').onclick=()=>slashAgainstShield('blockGuard');
$('sliceBreak').onclick=()=>slashAgainstShield('blockBreak');
// Draw from the audio playback clock so a delayed render never shifts the following hit.
function playSheet(id,anchor,speed){
  const key=serial;
  const el=$('target-'+id), canvas=el.querySelector('canvas'),brush=canvas.getContext('2d');
  const img=sheets[attackById[id][1]];
  const update=()=>{
    if(key!==serial)return;
    const elapsed=(ctx.currentTime-anchor)*speed*1000;
    const tail=Math.max(0,(elapsed-16000/24)/120);
    if(tail>=1){canvas.style.opacity=0;el.classList.remove('lit');return}
    if(elapsed>=0 && img.naturalWidth){
      const frame=Math.min(15,Math.floor(elapsed*24/1000));
      const fade=Math.sin(tail*Math.PI/2);
      brush.clearRect(0,0,200,200);
      brush.drawImage(img,frame%4*200,Math.floor(frame/4)*200,200,200,0,0,200,200);
      canvas.style.opacity=.96*(1-fade);
      canvas.style.transform='scale('+(1+.0963*fade)+')';
      el.classList.add('lit');
    }
    requestAnimationFrame(update);
  };
  update();
}
function lightCue(id,j,original){
  const b=$('cue-'+id+'-'+j+'-'+Number(original));
  if(!b || b.classList.contains('lit'))return;
  b.classList.add('lit');
  after(4*intervals[id]+220,()=>b.classList.remove('lit'));
}

