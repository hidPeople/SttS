// Reuse the exact MP3 takes heard in the water comparison, without invoking ffmpeg.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const output='../../../docs/outputs/';
const catalog=read(output+'ui-card-se.html').match(/^const session = (.*);$/m);
assert(catalog,'Build ui-card-se.html first');
const {rows}=JSON.parse(catalog[1]);
const bundle=(entry,options)=>buildSync({
  entryPoints:[fileURLToPath(new URL(entry,import.meta.url))],
  bundle:true,write:false,...options,
}).outputFiles[0].text;
const data=async name=>import('data:text/javascript;base64,'+Buffer.from(
  bundle('../../../src/data/'+name+'.ts',{platform:'node',format:'esm'})
).toString('base64'));
const {ENEMY_DEFINITIONS}=await data('enemies');
const {SE_FILES,SE_MIX,intentSound,ENEMY_SELECTION_SOUNDS}=await data('soundEffects');
const picks=JSON.parse(read('water.js').match(/^const previousPicks=(.*);$/m)[1]
  .replace(/(\w+):/g,'"$1":'));
const sounds={};
function include(take,group,label,letter){
  assert(take?.src.startsWith('data:audio/mpeg;base64,') && take.ms>0,take?.name);
  const {title,ms,src,wave,name}=take;
  return sounds[name]??={title,ms,src,wave,group,label,letter,gain:.8};
}
for(const row of rows){
  if(row.id.endsWith('Wet'))row.takes.forEach((take,j)=>include(take,'new',row.label,'ABCD'[j]));
  for(const j of picks[row.id]??[])include(row.takes[j],'previous','前回','');
}
const count=group=>Object.values(sounds).filter(s=>s.group===group).length;
assert.equal(count('new'),48);
assert.equal(count('previous'),9);
function mix(cue){
  const layers=typeof cue==='string'?[{sound:cue}]:cue;
  assert(layers?.length && layers.length<=2,'Missing or unsupported move sound');
  return layers.map(({sound,delayMs=0,gain=1})=>{
    const file=SE_FILES[sound]+'.mp3';
    const take=rows.flatMap(row=>row.takes).find(t=>t.name===file);
    assert(take,'Missing preview for '+file);
    include(take,'current','現行','').gain=SE_MIX[sound]?.gain??1;
    return {file,delay:delayMs,volume:Math.round(gain*100)};
  });
}

const actors=['slime','aphrodisiacSlime','slimeColony'].map(id=>{
  const enemy=ENEMY_DEFINITIONS[id], moves=new Map();
  for(const [key,table] of Object.entries(enemy)){
    if(!/^intents($|_)/.test(key))continue;
    const mode=({intents:'通常',intents_E:'誘惑',intents_B:'拘束'})[key]??key;
    for(const intent of table){
      const success=intentSound(id,intent.id,true),failure=intentSound(id,intent.id,false);
      const damage=intent.effects.find(e=>e.target==='player' && ['epDamage','hpDamage'].includes(e.kind));
      for(const missed of failure?[false,true]:[false]){
        const code=id+'.'+intent.id+(missed?'.miss':'');
        if(!moves.has(code))moves.set(code,{
          code,title:intent.label.ja+(failure?(missed?'（失敗）':'（成功）'):''),
          modes:[],options:((missed?failure:success).choices??[missed?failure:success]).map(mix),
          art:missed?undefined:damage?.attackAttribute,amount:damage?.amount??1,
          kind:missed?'miss':damage?.kind==='hpDamage'?'hp':'ep',
        });
        moves.get(code).modes.push(mode);
      }
    }
  }
  const click=ENEMY_SELECTION_SOUNDS[id];
  moves.set('click',{code:id+'.click',title:'クリック時',modes:['敵選択'],options:(click.choices??[click]).map(mix),kind:'miss'});
  return {id,title:enemy.name.ja,moves:[...moves.values()]};
});
const renderer=bundle('preview.ts',{platform:'browser',format:'iife',globalName:'preview',
  define:{'import.meta.url':'"file:///src/data/sprites.ts"'}});
const script=[renderer,'const lab = '+JSON.stringify({actors,sounds})+';',read('slime-moves.js')].join('\n');
new Function(script);
assert(!script.includes('</script>'));
const html=read('slime-moves.html').replace('/*LAB*/',()=>script).replaceAll('\r\n','\n');
writeFileSync(new URL(output+'slime-moves.html',import.meta.url),html);
console.log('slime-moves.html',actors.map(a=>[a.title,a.moves.length]),Object.keys(sounds).length,'sounds');
