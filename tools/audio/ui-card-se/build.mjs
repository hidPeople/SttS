import {wetRows,wetTones} from './wet.mjs';
import {waterRows} from './water.mjs';
// node tools/audio/ui-card-se/build.mjs [--mp3 | --game]   (ffmpeg with libmp3lame on PATH)
import {buildSync} from 'esbuild';
import {encounterRows} from './encounter.mjs';
import {battleRows,battleFamilies} from './battle.mjs';
import {polished,families,gestures,turnVariants,softLevels,soften,makeSound,rate,sigilBlends,mixSigil} from './sounds.mjs';
import {existsSync,statSync,mkdirSync,readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../../../docs/outputs/',import.meta.url));
const scratch=mkdtempSync(join(tmpdir(),'stts-se-'));
const game=process.argv.includes('--game');
const exportMp3=game||process.argv.includes('--mp3');
const destination=fileURLToPath(new URL(game?'../../../assets/se/':'../../../node_modules/.cache/ui-card-se/',import.meta.url));
const selected=new Set();
async function readConfig(file){
  const entry=new URL('../../../src/data/'+file+'.ts',import.meta.url);
  const data=buildSync({entryPoints:[fileURLToPath(entry)],define:{'import.meta.url':JSON.stringify(entry.href)},
    platform:'node',bundle:true,write:false,format:'esm'}).outputFiles[0].text;
  return import('data:text/javascript;base64,'+Buffer.from(data).toString('base64'));
}
const {SE_FILES,SE_MIX,intentSound,impactSound,BLOCK_SOUND_GAP_MS}=await readConfig('soundEffects');
const {BLOCK_PRESENTATION:block}=await readConfig('blockPresentation');
if(game){
  for(const name of Object.values(SE_FILES).flat()){
    // se_* are supplied masters. Validate their presence without regenerating them.
    if(name.startsWith('se_'))assert(statSync(join(destination,name+'.mp3')).size>0,name);
    else if(!process.argv.includes('--missing') || !existsSync(join(destination,name+'.mp3')))selected.add(name+'.mp3');
  }
}
mkdirSync(root,{recursive:true});
if(exportMp3)mkdirSync(destination,{recursive:true});
function ffmpeg(args,input) {
  const res=spawnSync('ffmpeg',['-nostdin','-loglevel','error',...args],{input,windowsHide:true});
  if(res.error)throw res.error;
  if(res.status!==0)throw Error(res.stderr.toString());
  return res.stdout;
}
const originals=families.map(([key])=>key);
const turnKeys=originals.concat(turnVariants.map(v=>v[0]));
const rows=gestures.map(([id,label])=>({id,label,takes:[]}));
let total=0, highest=0, count=0;
function encode(pcm,name,title,ms){
  if(game&&!selected.delete(name))return;
  const file=join(scratch,name);
  try {
    ffmpeg(['-f','s16le','-ar',String(rate),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','160k','-write_xing','1',file],pcm);
    const mp3=readFileSync(file);
    // Check actual MP3 output and derive the displayed waveform from it, not from the synthesizer.
    const decoded=ffmpeg(['-i',file,'-f','f32le','-ac','1','-ar',String(rate),'pipe:1']);
    const arr=new Float32Array(decoded.buffer,decoded.byteOffset,decoded.length/4);
    // Older LAME builds sometimes retain a fraction of a frame as trailing padding.
    const frames=pcm.length/2;
    assert(arr.length>=frames && arr.length-frames<1152,name+' unexpected sample count '+arr.length+' vs '+frames);
    let energy=0, residual=0;
    for(let k=0;k<frames;k++){
      const sample=pcm.readInt16LE(k*2)/32768;
      energy+=sample**2;
      residual+=(arr[k]-sample)**2;
    }
    assert(residual<energy*.2,name+' encoding or alignment error');

    const peak=Math.max(...arr.map(Math.abs));
    assert(peak>.01 && peak<.95,name+' invalid peak '+peak);
    highest=Math.max(highest,peak);
    const wave=Array.from({length:56},(_,k)=>{
      const part=arr.subarray(Math.floor(k*arr.length/56),Math.floor((k+1)*arr.length/56));
      return Math.round(100*(Math.max(...part.map(Math.abs))/peak)**.72);
    });
    if(exportMp3)writeFileSync(join(destination,name),mp3);
    total+=mp3.length;
    count++;
    return {title,ms,wave,name,src:'data:audio/mpeg;base64,'+mp3.toString('base64')};
  } finally {try{unlinkSync(file)}catch(e){if(e.code!=='ENOENT')throw e}}
}
try {
  if(game){
    const neonName=SE_FILES.titleNeon+'.mp3';
    if(selected.has(neonName)){
      const {TITLE_BEATS}=await readConfig('../ui/titleLogo');
      const {renderNeon}=await import('./titleNeonSound.mjs');
      const wave=renderNeon('B',TITLE_BEATS,rate,0.30,0.40);
      const pcm=Buffer.alloc(wave.length*2);
      for(let i=0;i<wave.length;i++)pcm.writeInt16LE(Math.round(wave[i]*32767),i*2);
      encode(pcm,neonName,'放電の束',Math.round(wave.length*1000/rate));
    }
    const {renderHeartbeat}=await import('./heartbeatSound.mjs');
    const rendered=new Map();
    for(const name of selected){
      const wet=/^(\w+Wet)-([A-D])-(\w+)\.mp3$/.exec(name);
      if(wet){
        const wetTone=wetTones.find(t=>t.code===wet[3]);
        assert(wetTone,name);
        const pcm=makeSound(wet[1],'ABCD'.indexOf(wet[2]),{wetTone});
        encode(pcm,name,name,Math.round(pcm.length*500/rate));
        continue;
      }
      const match=/^(sigil|blackLove)-smooth-(\d+)\.mp3$/.exec(name);
      if(!match)continue;
      const gap=Number(match[2]),id=match[1]==='sigil'?'sigil':'black';
      if(!rendered.has(gap))rendered.set(gap,renderHeartbeat(gap));
      const pcm=rendered.get(gap)[id];
      encode(pcm,name,name,Math.round(pcm.length*500/rate));
    }
  }
  for(const [i,row] of rows.entries()){
    const {id}=row;
    if(game && ![...selected].some(name=>name.startsWith(id+'-')))continue;
    const keys=id==='end'?turnKeys:originals;
    for(const [j,letter] of keys.entries()){
      const meta=j<families.length?gestures[i][j+2]:turnVariants[j-families.length].slice(1,3);
      if(!meta)continue;
      const [title,ms]=meta;
      const pcm=makeSound(id,j,{block});
      if(!game && polished[id]===j){
        const before=makeSound(id,j,{previous:true});
        row.previous=encode(id in softLevels?soften(before,softLevels[id]):before,id+'-'+letter+'-previous.mp3',title,ms);
      }
      const original=encode(pcm,id+'-'+letter+'.mp3',title,ms);
      if(id in softLevels){
        (row.original??=[]).push(original);
        row.takes.push(encode(soften(pcm,softLevels[id]),id+'-'+letter+'-soft.mp3',title,ms));
      }else row.takes.push(original);
    }
  }
  const sigil=rows.find(row=>row.id==='sigil');
  for(const mix of sigilBlends){
    const pcm=mixSigil(mix);
    sigil.takes.push(encode(pcm,'sigil-'+mix.key+'.mp3',mix.title,Math.round(pcm.length*500/rate)));
  }
} finally {rmdirSync(scratch)}
console.log('Verified '+count+' MP3s, '+total+' bytes, maximum peak '+(20*Math.log10(highest)).toFixed(2)+' dBFS');
if(game){
  assert.equal(selected.size,0,'Missing sound recipes: '+[...selected].join(', '));
  console.log('Updated assets/se');
} else {
  buildCatalog();
}

function buildCatalog(){
  const sheets={};
  for(const id of ['strike','slash','slice','mucus','aphrodisiac_mucus','love1','love2','love3','love4','love5','blackLove1','blackLove2','blackLove3','slime_idle','aphrodisiac_slime_idle','slime_colony_idle']){
    const data=readFileSync(new URL('../../../assets/sprite/'+id+'.png',import.meta.url));
    assert.equal(data.readUInt32BE(16),800);
    assert.equal(data.readUInt32BE(20),800);
    sheets[id]='data:image/png;base64,'+data.toString('base64');
  }
  sheets.sigil='data:image/png;base64,'+readFileSync(new URL('../../../assets/image/ui/Sigil.png',import.meta.url)).toString('base64');
  const renderer=buildSync({
    entryPoints:[fileURLToPath(new URL('./preview.ts',import.meta.url))],
    platform:'browser',bundle:true,write:false,format:'iife',globalName:'preview',
    define:{'import.meta.url':'"file:///src/data/sprites.ts"'},
  }).outputFiles[0].text;
  const source=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n');
  function selectedTake(key){
    const row=rows.find(r=>r.takes.some(t=>t.name===SE_FILES[key]+'.mp3'));
    assert(row,'Missing preview for '+key);
    return {key,id:row.id,j:row.takes.findIndex(t=>t.name===SE_FILES[key]+'.mp3'),gain:SE_MIX[key]?.gain??1};
  }
  const adopted=Object.entries({
    buff:'バフ付与',strongDebuff:'強力なデバフ',debuff:'汎用デバフ',miss:'Miss',
    blockGuard:'ブロック成功',blockBreak:'ブロック破壊',hpHeal:'HP回復',
    statusClear:'状態解除',blockGain:'ブロック獲得',turnStart:'ターン開始',
    queueCard:'カード予約',unqueueCard:'予約解除',
  }).map(([key,label])=>({...selectedTake(key),label}));
  const attackTiming={
    enemySlash:impactSound('slice',{source:'enemyIntent'}).delayMs,
    crescent:impactSound('slash',{source:'card',card:{id:'crescentSlash'}}).delayMs,
    blockGap:BLOCK_SOUND_GAP_MS,
    sliceGain:SE_MIX.slice.gain,
  };
  const waterIds=[...waterRows,...wetRows].map(r=>r[0]);
  // Resolve current sounds from game data, including the colony's two-layer cues.
  const waterMoves={
    gurgle:['jiggle'], wobble:['jiggle','jiggle'], adhere:['cling','cling'],
    soak:['parasite','parasiteV'], slip:['intrusion','intrudedV'],
    pounce:['jump','ramming'], spit:['mucus','mucus'], corrode:['ooze','acidOoze'],
    syrup:['ooze','aphrodisiacOoze','aphrodisiacSlime'],
    deluge:['cover','cover','slimeColony'], twin:['dual','doubleParasite','slimeColony'],
    surf:['sea','acidSea','slimeColony'],
  };
  const waterPlan=waterIds.map(id=>{
    const base=id.replace(/Wet$/,'');
    const [move,intent,actor='slime']=waterMoves[base];
    const cue=intentSound(actor,intent,true);
    if(intent)assert(cue,'Missing reference '+id);
    const options=(cue?.choices??[cue]).map(option=>{
      const layers=typeof option==='string'?[{sound:option}]:option??[];
      return layers.map(({sound,delayMs=0,gain=1})=>{
        const take=selectedTake(sound);
        return {...take,delayMs,gain:gain*take.gain};
      });
    });
    return {id,base,move,actor,current:options[0],options};
  });
  const html=source('page.html').replace('/*COUNT*/',String(count)).replace('/*SOUND_DATA*/',()=>JSON.stringify({families,rows,turnVariants,softLevels,sheets,adopted,block,waterPlan,attackTiming,endTurn:selectedTake('endTurn'),encounterIds:encounterRows.map(r=>r[0]),battleFamilies,battleIds:battleRows.map(r=>r[0]),polished})).replace('/*PLAYER*/',()=>renderer+'\n'+source('player.js').replace('/*MIX*/',()=>source('mix.js')+'\n'+source('effects.js')+'\n'+source('slimes.js')+'\n'+source('water.js')));
  const script=html.split('<script>')[1].split('</script>')[0];
  new Function(script);
  assert.equal(html.match(/data:audio\/mpeg;base64,/g).length,count);
  writeFileSync(join(root,'ui-card-se.html'),html);
  console.log('Created docs/outputs/ui-card-se.html');
}
