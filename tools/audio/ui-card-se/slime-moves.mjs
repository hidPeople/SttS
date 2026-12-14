// Reuse the offline catalogues; read supplied game MP3s directly.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const output='../../../docs/outputs/';
const catalog=read(output+'ui-card-se.html').match(/^const session = (.*);$/m);
assert(catalog,'Build ui-card-se.html first');
const {rows}=JSON.parse(catalog[1]);
const depth=read(output+'water-depth.html').match(/^const \{modes,rows\}=(.*);$/m);
assert(depth,'Build water-depth.html first');
const variants=JSON.parse(depth[1]);
const bundle=(entry,options)=>buildSync({
  entryPoints:[fileURLToPath(new URL(entry,import.meta.url))],
  bundle:true,write:false,...options,
}).outputFiles[0].text;
const data=async name=>import('data:text/javascript;base64,'+Buffer.from(
  bundle('../../../src/'+name+'.ts',{platform:'node',format:'esm'})
).toString('base64'));
const {ENEMY_DEFINITIONS,ENEMY_TRAIT_REACTIONS}=await data('data/enemies');
const {STATUS_DESCRIPTIONS}=await data('data/statuses');
const {statusLabelTone}=await data('models/statusLabel');
const {RIBBON_HUD}=await data('data/ui');
const {SE_FILES,SE_MIX,intentSound,impactSound,statusApplicationSound,STATUS_TRIGGER_SOUNDS,STATUS_REMOVAL_SOUNDS,
  OVERLAY_SOUNDS,ENEMY_SELECTION_SOUNDS}=await data('data/soundEffects');
const picks=JSON.parse(read('water.js').match(/^const previousPicks=(.*);$/m)[1]
  .replace(/(\w+):/g,'"$1":'));
const sounds={};
const prefix='data:audio/mpeg;base64,';
function include(take,group,label,letter=''){
  assert(take?.src.startsWith(prefix) && take.ms>0,take?.name);
  const {title,ms,src,wave,name}=take;
  return sounds[name]??={title,ms,src,wave,group,label,letter,gain:.8};
}
for(const row of rows){
  if(row.id.endsWith('Wet'))row.takes.forEach((take,j)=>include(take,'new',row.label,'ABCD'[j]));
  for(const j of picks[row.id]??[])include(row.takes[j],'previous','前回');
}
for(const {key,group,title,ms,audio} of variants.rows){
  assert.equal(sounds[key+'.mp3']?.title,title,key);
  for(const {code,name} of variants.modes){
    if(code==='original')continue;
    const {wave,src}=audio.find(t=>t.code===key+'-'+code);
    include({name:key+'-'+code+'.mp3',title:title+'（'+name+'）',ms,wave,src:prefix+src},code,group,key.at(-1));
  }
}
for(const group of ['new','low','soft','deep','previous']){
  assert.equal(Object.values(sounds).filter(s=>s.group===group).length,group==='previous'?9:48);
}

const supplied={
  machineIdle:'アイドリング',machinePiston:'強制アクメピストン',
  slimeIntrusion:'侵入付与',slimeInfestation:'寄生付与',swallow:'嚥下',slimeWet:'粘液',
};
const takes=new Map(rows.flatMap(row=>row.takes.map(t=>[t.name,t])));
// Saved mixes from the first page may still refer to retired game assets.
for(const [file,gain] of [['mucus-D',.85],['mucus-C',.8],['mucus-B',.8],['aphrodisiacMucus-B',.85]]){
  include(takes.get(file+'.mp3'),'legacy','旧採用音').gain=gain;
}
function gameSound(sound,base){
  const name=base+'.mp3';
  const path=fileURLToPath(new URL('../../../assets/se/'+name,import.meta.url));
  const bytes=readFileSync(path);
  const src=prefix+bytes.toString('base64');
  const take=takes.get(name);
  if(take?.src===src)include(take,'current','本体');
  else if(sounds[name]?.src!==src){
    // Measure the actual master including its MP3 trim, once per file.
    const b=execFileSync('ffmpeg',['-v','error','-nostdin','-i',path,'-ac','1','-ar','16000','-f','f32le','pipe:1'],{windowsHide:true});
    const samples=new Float32Array(b.buffer,b.byteOffset,b.length/4);
    const wave=new Array(72).fill(0);
    samples.forEach((v,i)=>{
      const j=Math.floor(i*wave.length/samples.length);
      wave[j]=Math.max(wave[j],Math.abs(v));
    });
    const peak=Math.max(...wave);
    assert(peak>0,name);
    const label=supplied[sound]??'本体';
    const title=take?.title??(label+' · '+base);
    const measured={name,title,ms:Math.round(samples.length/16),wave:wave.map(v=>Math.round(100*(v/peak)**.73)),src};
    Object.assign(include(measured,'current',label),measured);
  }
  sounds[name].gain=SE_MIX[sound]?.gain??1;
  return name;
}

// An array of files for one key is a random draw, not a chord.
// Expand independent draws within each take and preserve layer timing.
function options(cue){
  if(!cue)return [[]];
  return (cue.choices??[cue]).flatMap(take=>{
    const layers=typeof take==='string'?[{sound:take}]:take;
    assert(layers.length && layers.length<=2);
    return layers.reduce((mixes,{sound,delayMs=0,gain=1})=>{
      const files=[].concat(SE_FILES[sound]).map(base=>gameSound(sound,base));
      return mixes.flatMap(mix=>files.map(file=>[...mix,{file,delay:delayMs,volume:Math.round(gain*100)}]));
    },[[]]);
  });
}

const sharedStatuses=new Map();
const actors=['slime','aphrodisiacSlime','slimeColony','grunt','ForcedOrgasmMachine'].map(id=>{
  const enemy=ENEMY_DEFINITIONS[id],moves=new Map(),statuses=new Set();
  const group=id==='grunt'?[enemy,ENEMY_DEFINITIONS.prologueGrunt]:[enemy];
  function add(key,title,mode,cue,props={}){
    const code=id+'.'+key;
    if(!moves.has(code))moves.set(code,{code,title,modes:[],options:options(cue),kind:'miss',...props});
    const m=moves.get(code);
    if(!m.modes.includes(mode))m.modes.push(mode);
  }
  for(const definition of group)for(const [key,table] of Object.entries(definition)){
    if(!/^intents($|_)/.test(key))continue;
    const mode=({intents:'通常',intents_E:'誘惑',intents_B:'拘束'})[key]??key;
    for(const intent of table){
      for(const e of intent.effects)if(e.kind==='status')statuses.add(e.status);
      const success=intentSound(definition.id,intent.id,true),failure=intentSound(definition.id,intent.id,false);
      const damage=intent.effects.filter(e=>e.target==='player' && ['epDamage','hpDamage'].includes(e.kind));
      const part=intent.effects.find(e=>/^Insert[VAM]$/.test(e.status))?.status.slice(-1)??'';
      const title=intent.label.ja+part;
      // Retain the keys used for drafts before these moves had intent IDs.
      const name=['insertV','insertA','lustfulThrust'].includes(intent.id)?title:intent.id??title;
      const hit=damage[0],art=hit?.attackAttribute;
      const impact=impactSound(art,{source:'enemyIntent',sourceId:definition.id,intent});
      const cue=success??(art==='love'?(hit.amount>=4?'loveMany':'love'):impact?.sound);
      add(name,title+(failure?'（成功）':''),mode,cue,{
        art,amount:hit?.amount??1,kind:!hit?'miss':hit.kind==='hpDamage'?'hp':'ep',
        startMs:success?0:impact?.delayMs??0,
        loop:typeof success==='string'?SE_MIX[success]?.intentLoop:undefined,
        sprite:id==='grunt'&&(part||intent.id||key==='intents_E')?'gruntCharm':id,
      });
      if(failure)add(name+'.miss',title+'（失敗）',mode,failure);
    }
  }
  // Reactions can also establish a connection without a matching intent.
  const traitRules=(enemy.traits??[]).flatMap(t=>ENEMY_TRAIT_REACTIONS[t]??[]);
  for(const reaction of [...(enemy.reactionRules??[]),...traitRules]){
    for(const rule of [reaction,...(reaction.variants??[])]){
      for(const effect of rule.effects??[])if(effect.kind==='status')statuses.add(effect.status);
    }
  }
  for(const status of statuses){
    const tone=statusLabelTone(status);
    if(!tone)continue;
    const def=STATUS_DESCRIPTIONS[status];
    const cue=statusApplicationSound(status,def,tone);
    if(/^Insert[VAM]$/.test(status)){
      sharedStatuses.set(status,{code:'common.apply.'+status,title:def.name.ja+'の付与',modes:['全敵共通'],
        options:options(cue),kind:'miss',sprite:'gruntCharm',notice:def.name.ja,tone});
      continue;
    }
    add('apply.'+status,def.name.ja+'の付与','状態付与',cue,{notice:def.name.ja,tone});
  }
  const infestation=[...statuses].find(status=>STATUS_TRIGGER_SOUNDS[status]);
  if(infestation){
    add('trigger','寄生の発動','状態発動',STATUS_TRIGGER_SOUNDS[infestation]);
    add('wet','汚れの付着','汚れ',OVERLAY_SOUNDS[id==='aphrodisiacSlime'?'slime_pink':'slime_blue']);
  }
  add('click','クリック時','敵選択',ENEMY_SELECTION_SOUNDS[id],{gain:.45});
  return {id,title:enemy.name.ja+(id==='grunt'?'（当直含む）':''),moves:[...moves.values()]};
});

const {enemyPulseTimes}=await data('ui/ribbonMotion');
const pulses=enemyPulseTimes.map(p=>Math.round(p.startMs));
const afterPulses=enemyPulseTimes.map(p=>Math.round(p.endMs));
actors.push({id:'common',title:'共通（付与・解除・EP放出・ハート）',moves:[
  ...sharedStatuses.values(),
  ...Object.entries(STATUS_REMOVAL_SOUNDS).map(([id,cue])=>{
    const title=STATUS_DESCRIPTIONS[id].name.ja+'解除';
    return {code:'common.remove.'+id,title,modes:['全敵共通'],options:options(cue),kind:'miss',
      sprite:id.startsWith('Intruded')?'slimeColony':'gruntCharm',notice:title,tone:statusLabelTone(id),removal:true};
  }),
  {code:'common.release',title:'EP放出（汎用）',modes:['全敵共通'],options:options('enemyRelease'),kind:'release',pulses},
  {code:'common.oral',title:'嚥下（M条件・放出後）',modes:['M自傷カード・挿入M'],options:options('swallow'),kind:'release',pulses:afterPulses},
  ...[1,4].map(n=>({code:'common.heart'+n,title:'ハート（'+(n===1?'1～3個':'4個以上')+'）',
    modes:['EPダメージ'],options:options(n===1?'love':'loveMany'),kind:'ep',art:'love',amount:n,sprite:'grunt'})),
]});
const moves=actors.flatMap(a=>a.moves);
assert.equal(new Set(moves.map(m=>m.code)).size,moves.length);
for(const m of moves){
  assert(m.options.length && m.options.every(l=>l.length),m.code);
}
const renderer=bundle('preview.ts',{platform:'browser',format:'iife',globalName:'preview',
  define:{'import.meta.url':'"file:///src/data/sprites.ts"'}});
const api=new Function(renderer+';return preview;')();
for(const a of actors)for(const m of a.moves){
  if(m.kind==='release')continue;
  for(const file of [api.actorSheet(m.sprite??a.id),...api.assets(m.art)]){
    assert(existsSync(new URL('../../../assets/sprite/'+file+'.png',import.meta.url)),file);
  }
}
const script=[renderer,'const lab = '+JSON.stringify({actors,sounds,releaseMs:RIBBON_HUD.enemyReleaseDuration})+';',read('slime-moves.js')].join('\n');
new Function(script);
assert(!script.includes('</script>'));
const html=read('slime-moves.html').replace('/*LAB*/',()=>script).replaceAll('\r\n','\n');
writeFileSync(new URL(output+'slime-moves.html',import.meta.url),html);
console.log('slime-moves.html',actors.map(a=>[a.title,a.moves.length]),Object.keys(sounds).length,'sounds');
