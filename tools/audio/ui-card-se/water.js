// One preview per action. The game mix, including delayed layers, is built into current.
const waterGroups={voice:['gurgle'],motion:['wobble','adhere','soak','slip'],
  attack:['pounce','spit','corrode','syrup'],colony:['deluge','twin','surf']};
const previousPicks={wobble:[1],adhere:[3],soak:[1],slip:[0],pounce:[1],deluge:[0],twin:[1],surf:[0,2]};
let waterFilter='all',waterSet='wet';
const waterPlans=Object.fromEntries(session.waterPlan.map(plan=>[plan.id,plan]));
const waterRowsShown=()=>session.waterPlan.filter(({id,base})=>
  (waterSet==='wet')===(id!==base) && (waterFilter==='all'||waterGroups[waterFilter].includes(base)));
const waterIdle=new Map();

function waterMotion(id){
  const {actor,move}=waterPlans[id];
  const spec=[...sharedMoves,...colonyMoves].find(m=>m.id===move);
  return {...spec,actor,waterId:id,title:byId[id].label};
}
function renderWater(){
  waterIdle.clear();
  all('[data-water-set]').forEach(b=>{
    const active=b.dataset.waterSet===waterSet;
    b.classList.toggle('dark',active);
    b.setAttribute('aria-pressed',String(active));
  });
  all('[data-water-filter]').forEach(b=>{
    const active=b.dataset.waterFilter===waterFilter;
    b.classList.toggle('dark',active);
    b.setAttribute('aria-pressed',String(active));
  });
  const group=waterRowsShown();
  $('waterGrid').innerHTML=group.map(({id,base,current,actor})=>{
    const row=byId[id];
    const previous=id===base?'':(previousPicks[base]||[]).map(j=>
      '<button class="series previous" data-previous="'+id+'" data-index="'+j+'">'+icon('play')+'前回　'+byId[base].takes[j].title+'</button>').join('');
    const before=waterPlans[id].options.map(take=>take.map(c=>byId[c.id].takes[c.j].title).join(' ＋ ')).join(' ／ ');
    const compare=before?'<button class="series" data-current="'+id+'" title="'+before+'">'+icon('play')+'現行</button>':'';
    const header='<div class="row-label" data-row="'+id+'"><div><h3><button data-select="'+id+'">'+byId[base].label+'</button></h3>'+
      '<span class="mini">'+(base==='gurgle'?'サンプル寄り':actorNames[actor])+'</span><div class="flex">'+compare+
      '<button class="series" data-water-series="'+id+'">'+icon('play')+'A→D</button></div>'+previous+'</div>'+
      '<canvas width="384" height="138" id="water-'+id+'" aria-hidden="true"></canvas></div>';
    return header+row.takes.map((t,j)=>cellHtml(row,{...t,title:code(j)+'　'+t.title},j)).join('');
  }).join('');
  for(const {id} of group){
    const m=waterMotion(id), canvas=$('water-'+id);
    prepareMove(m).then(()=>{
      if(!canvas.isConnected)return;
      const paint=preview.moveFrame(m.actor,m.kind||'ep',m.art,m.amount||1,sheets);
      const idle=()=>paint(canvas.getContext('2d'),-1);
      waterIdle.set(id,idle);
      idle();
    }).catch(fail);
  }
  choose(group[0].id);
  updateStars();
}
function waterEvents(id,j,at,speed){
  const m=waterMotion(id);
  if(j<=-2){
    const {base}=waterPlans[id],index=-2-j;
    const sounds='前回　'+byId[base].takes[index].title;
    return [[at/speed,base,index,0,1,1,false,{...m,sounds,previous:true}]];
  }
  if(j===-1){
    const {options}=waterPlans[id];
    const current=options[Math.floor(Math.random()*options.length)];
    const sounds='現行　'+current.map(t=>byId[t.id].takes[t.j].title).join(' ＋ ');
    return current.map((t,layer)=>[(at+t.delayMs)/speed,t.id,t.j,0,1,t.gain,false,{...m,layer,sounds,current:true}]);
  }
  return [[at/speed,id,j,0,1,1,false,{...m,sounds:code(j)+'　'+byId[id].takes[j].title}]];
}
function playWater(id,indices){
  choose(id);
  run(indices.flatMap((j,i)=>waterEvents(id,j,i*1240,Number($('rate').value))));
}
function animateWater(m,anchor,speed,j,ms){
  if(m.layer)return;
  const id=m.waterId,canvas=$('water-'+id),key=serial;
  const paint=preview.moveFrame(m.actor,m.kind||'ep',m.art,m.amount||1,sheets);
  const button=m.previous?document.querySelector('[data-previous="'+id+'"][data-index="'+j+'"]'):
    m.current?document.querySelector('[data-current="'+id+'"]'):$('take-'+id+'-'+j);
  mark(m.title+'　'+m.sounds,true);
  button.style.setProperty('--ms',ms+'ms');
  button.classList.add('playing');
  after(ms,()=>button.classList.remove('playing'));
  function frame(){
    if(key!==serial||!canvas.isConnected)return;
    const t=(ctx.currentTime-anchor)*1000*speed;
    if(t>1120){waterIdle.get(id)?.();return}
    paint(canvas.getContext('2d'),Math.max(0,t));
    requestAnimationFrame(frame);
  }
  frame();
}
all('[data-water-set]').forEach(b=>b.onclick=()=>{
  const base=waterPlans[selected].base;
  stopPlayback();waterSet=b.dataset.waterSet;renderWater();
  choose(waterSet==='wet'?base+'Wet':base);
});
all('[data-water-filter]').forEach(b=>b.onclick=()=>{
  stopPlayback();waterFilter=b.dataset.waterFilter;renderWater();
});
$('waterGrid').onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const {current,waterSeries,id,index,select}=button.dataset;
  if(select)return choose(select);
  if(button.dataset.previous)return playWater(button.dataset.previous,[-2-Number(index)]);
  if(current)return playWater(current,[-1]);
  if(waterSeries)return playWater(waterSeries,[0,1,2,3]);
  if(button.classList.contains('star')){choose(id);favorite(id,Number(index));return}
  playWater(id,[Number(index)]);
};
