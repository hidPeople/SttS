'use strict';
{
const {actors,sounds}=lab;
const $=id=>document.getElementById(id);
const storageKey='stts.slime.moves.v1';
const moves=actors.flatMap(a=>a.moves);
const drafts=new Map();
const copyMix=mix=>mix.map(layer=>({...layer}));
const clamp=(n,max)=>Math.min(max,Math.max(0,Math.round(n)));
function valid(mix){
  return Array.isArray(mix) && [1,2].includes(mix.length) && mix.every((l,i)=>
    l && Object.hasOwn(sounds,l.file) && l.delay===clamp(l.delay,i?1500:0) && l.volume===clamp(l.volume,100));
}
try{
  const previous=JSON.parse(localStorage.getItem(storageKey)||'{}');
  for(const m of moves){
    const saved=previous[m.code];
    // Older drafts store a single array of layers.
    const options=valid(saved)?[saved]:saved;
    if(Array.isArray(options) && options.length && options.every(valid) &&
      JSON.stringify(options)!==JSON.stringify(m.options))drafts.set(m.code,options);
  }
}catch{}
let actor=actors[0], move=actor.moves[0], candidate=0, slot=0, filter='all';
const choices=(m=move)=>drafts.get(m.code)??m.options;
const mix=()=>choices()[candidate];
const shortName=layers=>layers.map(l=>sounds[l.file].title).join(' ＋ ')+
  (layers[1]?'　+'+layers[1].delay+'ms':'');
const describe=layers=>layers.map(({file,delay,volume},i)=>
  sounds[file].title+' '+volume+'%'+(i?'（+'+delay+'ms）':'')).join(' ＋ ');
function save(layers){
  const options=choices().slice();
  options[candidate]=layers;
  saveChoices(options);
}
function saveChoices(options){
  if(JSON.stringify(options)===JSON.stringify(move.options))drafts.delete(move.code);
  else drafts.set(move.code,options);
  try{
    localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(drafts)));
    $('saved').textContent='このブラウザに自動保存済み　ゲーム本体には反映されません';
  }catch{
    $('saved').textContent='自動保存できません。閉じる前に変更一覧をコピーしてください。';
  }
  updateMix();
}
function button(label,action,pressed){
  const b=document.createElement('button');
  b.textContent=label;
  b.onclick=action;
  if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
  return b;
}
function tag(name,text){
  const t=document.createElement(name);t.textContent=text;return t;
}

// All layers in one take share a single Web Audio clock, including short offsets.
let ctx, master, ticket=0, sources=[], frameId;
const buffers=new Map(),pics={},images=new Map();
function loadSound(file){
  if(!buffers.has(file)){
    const bytes=Uint8Array.from(atob(sounds[file].src.split(',')[1]),c=>c.charCodeAt(0));
    buffers.set(file,ctx.decodeAudioData(bytes.buffer).catch(e=>{buffers.delete(file);throw e}));
  }
  return buffers.get(file);
}
function loadImage(key){
  if(!images.has(key)){
    const img=new Image();
    img.src='../../assets/sprite/'+key+'.png';
    images.set(key,img.decode().then(()=>{pics[key]=img}));
  }
  return images.get(key);
}
const stage=$('sprite').getContext('2d');
async function prepareSprite(){
  const active=move;
  stage.clearRect(0,0,stage.canvas.width,stage.canvas.height);
  try{
    await Promise.all([preview.actorSheet(actor.id),...preview.assets(active.art)].map(loadImage));
    if(active===move)idle();
  }catch{
    $('warning').hidden=false;
    $('warning').textContent='演出画像を読み込めません。音声は画像なしで試聴できます。';
  }
}
function sprite(){
  if(!pics[preview.actorSheet(actor.id)] || preview.assets(move.art).some(k=>!pics[k]))return;
  return preview.moveFrame(actor.id,move.kind,move.art,move.amount||1,pics);
}
function idle(){sprite()?.(stage,-1)}
function stop(){
  ticket++;
  cancelAnimationFrame(frameId);
  for(const node of sources)node.stop();
  sources=[];
  $('needle').hidden=true;
  $('status').textContent='';
  idle();
}
const span=layers=>Math.max(...layers.map(l=>l.delay+sounds[l.file].ms));
function timeline(layers){
  const pen=$('wave').getContext('2d'),{width,height}=pen.canvas;
  pen.clearRect(0,0,width,height);
  const scale=width/span(layers);
  layers.forEach(({file,delay,volume},i)=>{
    const {wave,ms}=sounds[file],base=height*(i+.5)/layers.length;
    const step=ms*scale/wave.length;
    pen.fillStyle=i?'#c87535':'#0c8d82';
    pen.fillRect(scale*delay,base,ms*scale,1);
    wave.forEach((v,j)=>{
      const h=v*volume*.006/ layers.length;
      pen.fillRect(scale*delay+j*step,base-h,Math.max(1,step*.75),2*h);
    });
  });
}
async function play(list){
  stop();
  const current=ticket;
  try{
    if(!ctx){
      ctx=new AudioContext();
      master=ctx.createGain();
      master.gain.value=Number($('volume').value)/100;
      master.connect(ctx.destination);
    }
    await ctx.resume();
    if(current!==ticket)return;
    const audio=await Promise.all(list.map(({layers})=>Promise.all(layers.map(l=>loadSound(l.file)))));
    if(current!==ticket)return;
    let start=ctx.currentTime+.025;
    const segments=list.map(({layers,label},index)=>{
      const anchor=start;
      let duration=0;
      layers.forEach((layer,i)=>{
        const src=ctx.createBufferSource(),gain=ctx.createGain();
        src.buffer=audio[index][i];
        gain.gain.value=layer.volume/100*sounds[layer.file].gain;
        src.connect(gain).connect(master);
        src.start(anchor+layer.delay/1000);
        sources.push(src);
        duration=Math.max(duration,src.buffer.duration+layer.delay/1000);
      });
      start+=Math.max(.62,duration)+.28;
      return {anchor,layers,label,duration};
    });
    let active,paint;
    function advance(){
      if(current!==ticket)return;
      const now=ctx.currentTime;
      const segment=segments.findLast(s=>s.anchor<=now)??segments[0];
      if(active!==segment){
        active=segment;paint=sprite();
        timeline(segment.layers);
        $('status').textContent=segment.label;
      }
      const ms=Math.max(0,now-segment.anchor)*1000;
      if(!paint)paint=sprite();
      paint?.(stage,ms);
      $('needle').style.left=Math.min(99.8,ms/span(segment.layers)*100)+'%';
      $('needle').hidden=ms>segment.duration*1000;
      if(segment===segments.at(-1) && ms>=Math.max(900,segment.duration*1000)){
        stop();timeline(mix());return;
      }
      frameId=requestAnimationFrame(advance);
    }
    advance();
  }catch(error){
    if(current!==ticket)return;
    stop();timeline(mix());
    $('warning').hidden=false;
    $('warning').textContent='再生できませんでした。'+error.message;
  }
}
const original=()=>({layers:move.options[Math.floor(Math.random()*move.options.length)],label:'現行'});
const draft=(i=candidate)=>({layers:choices()[i],label:choices().length>1?'設定音 '+(i+1):'設定音'});
const draw=()=>choices().length===1?draft():draft(Math.floor(Math.random()*choices().length));
const listen=()=>play([draft()]);
$('original').onclick=()=>play([original()]);
$('draft').onclick=()=>play([draw()]);
$('compare').onclick=()=>play([original(),draw()]);
$('stop').onclick=()=>{stop();timeline(mix())};
$('volume').oninput=e=>{
  $('level').textContent=e.target.value+'%';
  if(master)master.gain.setTargetAtTime(e.target.value/100,ctx.currentTime,.008);
};

function choose(file){
  if($('solo').checked){
    play([{label:sounds[file].title,layers:[{file,delay:0,volume:100}]}]);return;
  }
  const layers=copyMix(mix());
  layers[slot].file=file;
  save(layers);listen();
}
const filters={all:'すべて',new:'新作 48',previous:'前回 9',current:'その他の現行音'};
function library(){
  $('filters').replaceChildren(...Object.entries(filters).map(([key,label])=>
    button(label,()=>{filter=key;library()},key===filter)));
  const query=$('query').value.trim().toLowerCase();
  const box=$('library');box.replaceChildren();
  for(const group of ['new','previous','current']){
    if(filter!=='all' && filter!==group)continue;
    const files=Object.entries(sounds).filter(([,s])=>s.group===group &&
      (s.title+s.label+s.letter).toLowerCase().includes(query));
    if(!files.length)continue;
    box.append(tag('h3',filters[group]));
    let last='';
    for(const [file,s] of files){
      if(s.label!==last){
        const row=tag('div',s.label);row.className='row';
        if(group!=='new')row.style.gridColumn='1/-1';
        else row.style.gridColumn='1';
        if(group==='new')box.append(row);
        last=s.label;
      }
      const b=button('',()=>choose(file));
      b.dataset.file=file;b.className='take';
      b.append(tag('span',s.title),tag('small',(s.letter?s.letter+'  ·  ':'')+s.ms+' ms'));
      box.append(b);
    }
  }
  if(!box.children.length)box.append(tag('h3','該当する音はありません'));
  highlight();
}
function highlight(){
  const layers=mix();
  const usage=new Map();
  for(const a of actors)for(const m of a.moves){
    function mark(layer,index,type,option=''){
      if(!usage.has(layer.file))usage.set(layer.file,{current:[],added:[]});
      usage.get(layer.file)[type].push(a.title+' ／ '+m.title+option+'（'+(index+1)+'音目）');
    }
    m.options.forEach((layers,j)=>layers.forEach((l,i)=>mark(l,i,'current',m.options.length>1?' ／ 設定音 '+(j+1):'')));
    drafts.get(m.code)?.forEach((layers,j,options)=>layers.forEach((l,i)=>{
      if(l.file!==m.options[j]?.[i]?.file)mark(l,i,'added',options.length>1?' ／ 設定音 '+(j+1):'');
    }));
  }
  $('library').dataset.slot=slot;
  for(const b of $('library').querySelectorAll('button')){
    const {current=[],added=[]}=usage.get(b.dataset.file)??{};
    b.classList.toggle('current',current.length>0);
    b.classList.toggle('added',added.length>0);
    b.title=[...current.map(s=>'現行　'+s),...added.map(s=>'新規　'+s)].join('\n');
    b.setAttribute('aria-pressed',String(b.dataset.file===layers[slot].file));
    b.classList.toggle('other',b.dataset.file===layers[1-slot]?.file);
  }
}
$('query').oninput=library;

function select(next,hear=true){
  stop();move=next;candidate=0;slot=0;
  $('title').textContent=move.title;
  $('mode').textContent=actor.title+' ／ '+move.modes.join('・');
  $('baseline').textContent='現行　'+(move.options.length>1?'ランダム '+move.options.length+'候補':describe(move.options[0]));
  $('baseline').title=move.options.map(describe).join('\n');
  updateMix();prepareSprite();
  if(hear)play([draw()]);
}
function updateMix(){
  const layers=mix();
  const options=choices(),multiple=options.length>1;
  $('actors').replaceChildren(...actors.map(a=>{
    const b=button(a.title,()=>{actor=a;select(a.moves[0],false)},actor===a);
    b.classList.toggle('changed',a.moves.some(m=>drafts.has(m.code)));
    return b;
  }));
  $('moves').replaceChildren(...actor.moves.map(m=>{
    const b=button('',()=>select(m),move===m);
    const name=tag('span','▶ '+m.title);
    name.classList.toggle('changed',drafts.has(m.code));
    const assigned=choices(m);
    b.append(name,tag('small',assigned.length>1?'ランダム　'+assigned.length+'候補':shortName(assigned[0])));
    return b;
  }));
  $('export').textContent='変更一覧　'+drafts.size+'件';
  $('reset').disabled=!drafts.has(move.code);
  $('draft').textContent=multiple?'▶ ランダム':'▶ 設定音';
  $('compare').textContent=multiple?'現行 → ランダム':'現行 → 設定音';
  $('deleteChoice').hidden=!multiple;
  $('choices').replaceChildren(...options.map((option,i)=>{
    const b=button('▶ '+(i+1)+'　'+shortName(option),()=>{
      candidate=i;slot=0;updateMix();listen();
    },candidate===i);
    b.title=describe(option);
    return b;
  }));
  $('target').textContent=$('solo').checked?'素材を単独試聴':move.title+
    (multiple?' ／ 設定音 '+(candidate+1):'')+' ／ '+(slot+1)+'音目を選択';
  $('layers').replaceChildren(...layers.map((l,i)=>{
    const b=button('',()=>{slot=i;updateMix()},i===slot);
    const name=tag('span',sounds[l.file].title);
    name.prepend(tag('b',(i+1)+'音目'));
    if(i)b.className='second';
    b.append(name,tag('small',(i?'+'+l.delay+'ms　':'')+l.volume+'%'));
    return b;
  }));
  if(!layers[1])$('layers').append(button('＋ 2音目を重ねる',()=>{
    slot=1;
    save([layers[0],{file:layers[0].file,delay:95,volume:46}]);
    listen();
  }));
  $('gain').value=$('gainN').value=layers[slot].volume;
  $('timing').hidden=!layers[1];
  $('delay').value=$('delayN').value=layers[1]?.delay??0;
  timeline(layers);highlight();
}
$('solo').onchange=updateMix;
$('addChoice').onclick=()=>{
  const options=[...choices(),copyMix(mix())];
  stop();candidate=options.length-1;slot=0;
  $('solo').checked=false;
  saveChoices(options);
  $('choices').scrollTop=$('choices').scrollHeight;
};
$('deleteChoice').onclick=()=>{
  if(choices().length<2)return;
  const options=choices().filter((_,i)=>i!==candidate);
  stop();candidate=Math.min(candidate,options.length-1);slot=0;
  saveChoices(options);
};
$('remove').onclick=()=>{slot=0;save([mix()[0]]);listen()};
$('reset').onclick=()=>{
  if(choices().length>1 && !confirm('この技の設定音をすべて現行の設定に戻しますか？'))return;
  candidate=0;slot=0;saveChoices(move.options);listen();
};
function adjust(key,value,hear){
  const layers=copyMix(mix());
  const delay=key==='delay';
  layers[delay?1:slot][delay?'delay':'volume']=clamp(value,delay?1500:100);
  save(layers);
  if(hear)listen();
}
for(const key of ['gain','delay']){
  $(key).oninput=e=>adjust(key,Number(e.target.value),false);
  $(key).onchange=listen;
  $(key+'N').onchange=e=>adjust(key,Number(e.target.value),true);
}
for(const step of [-10,-1,1,10]){
  $('steps').append(button((step>0?'+':'')+step,()=>adjust('delay',mix()[1].delay+step,true)));
}
$('export').onclick=()=>{
  $('result').value=actors.map(a=>{
    const lines=a.moves.filter(m=>drafts.has(m.code)).map(m=>{
      const options=choices(m);
      if(options.length===1)return m.title+'　'+describe(options[0]);
      return m.title+'　'+options.length+'候補から等確率でランダム\n'+
        options.map((layers,i)=>'　設定音 '+(i+1)+'　'+describe(layers)).join('\n');
    });
    return lines.length?['【'+a.title+'】',...lines].join('\n'):'';
  }).filter(Boolean).join('\n\n');
  $('copy').disabled=!drafts.size;
  $('copyStatus').textContent=drafts.size?'音量は各素材の基準音量に対する割合です。':'変更した技はまだありません。';
  $('summary').showModal();
};
$('close').onclick=()=>$('summary').close();
$('copy').onclick=async()=>{
  $('result').select();
  try{
    await navigator.clipboard.writeText($('result').value);
    $('copyStatus').textContent='コピーしました。';
  }catch{
    $('copyStatus').textContent='Ctrl+C でコピーしてください。';
  }
};
document.addEventListener('keydown',e=>{
  if($('summary').open || e.repeat || e.ctrlKey || e.altKey || e.metaKey)return;
  if(e.key==='Escape'){$('stop').click();return}
  if(e.target.matches('input,textarea'))return;
  if(e.code==='Space'){e.preventDefault();play([draw()])}
  if(e.key==='1')play([original()]);
});
library();
select(move,false);
}
