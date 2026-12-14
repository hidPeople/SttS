// node tools/audio/ui-card-se/build.mjs [--mp3]   (ffmpeg with libmp3lame on PATH)
import {buildSync} from 'esbuild';
import {families,gestures,turnVariants,softLevels,soften,makeSound,rate,sigilBlends,mixSigil} from './sounds.mjs';
import {mkdirSync,readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../../../docs/outputs/',import.meta.url));
const scratch=mkdtempSync(join(tmpdir(),'stts-se-'));
const exportMp3=process.argv.includes('--mp3');
mkdirSync(root,{recursive:true});
if(exportMp3)mkdirSync(join(root,'ui-card-se'),{recursive:true});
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
    if(exportMp3)writeFileSync(join(root,'ui-card-se',name),mp3);
    total+=mp3.length;
    count++;
    return {title,ms,wave,name,src:'data:audio/mpeg;base64,'+mp3.toString('base64')};
  } finally {try{unlinkSync(file)}catch(e){if(e.code!=='ENOENT')throw e}}
}
try {
  for(const [i,row] of rows.entries()){
    const {id}=row;
    const keys=id==='end'?turnKeys:originals;
    for(const [j,letter] of keys.entries()){
      const meta=j<families.length?gestures[i][j+2]:turnVariants[j-families.length].slice(1,3);
      if(!meta)continue;
      const [title,ms]=meta;
      const pcm=makeSound(id,j);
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
const html=source('page.html').replace('/*SOUND_DATA*/',()=>JSON.stringify({families,rows,turnVariants,softLevels,sheets})).replace('/*PLAYER*/',()=>renderer+'\n'+source('player.js').replace('/*MIX*/',()=>source('mix.js')+'\n'+source('effects.js')+'\n'+source('slimes.js')));
const script=html.split('<script>')[1].split('</script>')[0];
new Function(script);
assert.equal(html.match(/data:audio\/mpeg;base64,/g).length,count);
writeFileSync(join(root,'ui-card-se.html'),html);
console.log('Created docs/outputs/ui-card-se.html');
