// Run with "node tools/voice-cooldown/build.mjs". Outputs contain local audio, never ship them.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {buildVoiceIndex} from '../../scripts/voice-index.mjs';
import {createServer} from 'vite';

process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
const out='docs/outputs/voice-cooldown';
const load=k=>JSON.parse(readFileSync('src/data/'+k+'.json','utf8'));
const map=load('voiceSilence'), cues=buildVoiceIndex(map,load('voiceReview'));
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
const {BASE_VOICE_PROFILES}=await server.ssrLoadModule('/src/data/baseVoice.ts');
const {gaggedFiles}=await server.ssrLoadModule('/src/models/baseVoice.ts');
const {selectBaseVoices,selectVoicePool}=await server.ssrLoadModule('/src/models/voiceSelection.ts');
const {PEAK_RISE_DURATION}=await server.ssrLoadModule('/src/models/peakTiming.ts');
await server.close();
const files=Object.fromEntries(Object.keys(cues).filter(n=>/^\d\d_/.test(n)).map(n=>[Number(n.slice(0,2)),n]));
const canPlay=f=>!!cues[f]?.starts.length;
// All examples end without a base voice. Only the last audible base can trigger a release.
const releases=Object.entries(files).flatMap(([id,file])=>cues[file].gaggedRelease.map(({start,end},index)=>({
  id:Number(id),index:index+1,start,end,
})));
function releasePool(base,hit,tail){
  const file=files[base];
  if(!gaggedFiles.has(file)||hit?.length||!tail.length)return [];
  const {intensity}=BASE_VOICE_PROFILES[file];
  return releases.filter(r=>r.id===43?intensity>=50:intensity<=50);
}
const examples=[
  {name:'引き抜く · 挿入V',note:'EP 0 → 7 / 10。最初の反応を解除時の反応で上書きし、弱い声から呼吸へ戻す。',facts:{InsertV:1,inserted:1},base:18,hit:[21,19],tail:[16,14]},
  {name:'引き抜く · 挿入M',note:'EP 0 → 7 / 10。ベースの後にEP反応が挟まるので、Gagged解除音は追加しません。',facts:{InsertM:1,inserted:1,Gagged:1},base:35,hit:[10,11],tail:[15,14]},
  {name:'暴れる · 挿入V＋A',note:'2か所を同時に解除。EP反応が入らず、速いベースから直接切り替わる。',facts:{InsertV:1,InsertA:1,inserted:2},base:23,tail:[15,14]},
  {name:'噛みつく · 挿入M',note:'Mだけを解除。35番から解除音を挟んで14番の吐息へ移ります。',facts:{InsertM:1,inserted:1,Gagged:1},base:35,tail:[14]},
  {name:'暴れる · 侵入V',note:'14の後は呼吸を追加せず、現行と同じタイミングで無音になる。',facts:{IntrudedV:1,intruded:1},base:14,tail:[]},
  {name:'参考 · 指標60以上',note:'強い音から無音になる仮想例。15を連続2区間にしたときの長さを確認。',base:25,tail:[15,15,14]},
  {name:'暴れる · 挿入M＋V＋A',note:'3か所をまとめて解除。目標指標は50ですが、実際に流れる10番の指標は49です。',facts:{Gagged:1,InsertM:1,InsertV:1,InsertA:1,inserted:3},base:10,tail:[15,14]},
  {name:'参考 · 08から解除',note:'08番から直接無音になると仮定した試聴例です。43番の解除音から15番、14番へ移ります。',base:8,tail:[15,14]},
  {name:'参考 · 37から解除',note:'37番から直接無音になると仮定した試聴例です。43番の後に15番を2区間挟みます。',base:37,tail:[15,15,14]},
];
const rate=48000, bytesMs=rate*4/1000, silence=1800;
const quiet=Buffer.alloc(bytesMs*silence);
const decoded=new Map();
function audio(id){
  if(!decoded.has(id)){
    const r=spawnSync('ffmpeg',['-nostdin','-v','error','-i','assets/voice/'+files[id],'-map','0:a:0','-ar',String(rate),'-ac','2','-f','s16le','pipe:1'],{windowsHide:true,maxBuffer:96*1024**2});
    if(r.status!==0)throw r.error??Error(r.stderr.toString());
    decoded.set(id,r.stdout);
  }
  return decoded.get(id);
}
function releaseClip({id,index,start,end}){
  const name=files[id].slice(0,-4);
  const bytes=audio(id).subarray(start*bytesMs,end*bytesMs);
  assert.equal(bytes.length,(end-start)*bytesMs,name);
  return {id,kind:'release',index,start,ms:end-start,bytes,name};
}
function sample(id,kind,take,count=1,cut){
  const file=files[id], {starts,stops}=cues[file], pcm=audio(id);
  const options=starts.flatMap(start=>{
    const boundaries=stops.filter(t=>t>start);
    let n=count;
    while(kind==='base'&&boundaries[n-1]-start<1750)n++;
    const end=boundaries[n-1];
    return end&&end*bytesMs<=pcm.length&&(!cut||end-start>=cut)?[{start,end}]:[];
  });
  assert.ok(options.length>=3,file);
  const {start,end}=options[Math.floor(options.length*[.27,.56,.83][take])];
  const ms=cut??end-start;
  const bytes=Buffer.from(pcm.subarray(start*bytesMs,(start+ms)*bytesMs));
  // The first reaction can be interrupted mid-wave. Ease its last 4 ms to avoid a splice click.
  if(cut)for(let i=0;i<4*bytesMs;i+=2){
    const p=bytes.length-2-i;
    bytes.writeInt16LE(Math.round(bytes.readInt16LE(p)*i/(4*bytesMs)),p);
  }
  return {id,kind,start,ms,count,bytes,name:file.slice(0,-4),intensity:BASE_VOICE_PROFILES[file].intensity};
}
function wave(buffer){
  const header=Buffer.alloc(44);
  header.write('RIFF');header.writeUInt32LE(buffer.length+36,4);header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22);
  header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*4,28);header.writeUInt16LE(4,32);
  header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(buffer.length,40);
  return Buffer.concat([header,buffer]);
}
function embeddedAudio(wav){
  const r=spawnSync('ffmpeg',['-nostdin','-v','error','-i','pipe:0','-c:a','libmp3lame','-b:a','128k','-f','mp3','pipe:1'],
    {input:wav,windowsHide:true,maxBuffer:8*1024**2});
  if(r.status!==0)throw r.error??Error(r.stderr.toString());
  assert.ok(r.stdout.length>0);
  return 'data:audio/mpeg;base64,'+r.stdout.toString('base64');
}
mkdirSync(out,{recursive:true});
const scenarios=examples.map(({name,note,base,hit,tail,facts},i)=>{
  if(facts){
    assert.ok(selectBaseVoices(facts,canPlay).choices.some(c=>c.file===files[base]),name);
    assert.equal(selectBaseVoices({EP:hit?70:0},canPlay).choices.length,0);
    hit?.forEach((id,k)=>{
      const phase=k===0?facts:{Gagged:facts.Gagged??0};
      const event={...phase,'card:pullout':1,[facts.InsertM?'part:M':'part:V']:1};
      assert.ok(selectVoicePool('ep',event,canPlay).some(c=>c.file===files[id]),name);
    });
  }
  const pool=releasePool(base,hit,tail);
  // Hold the surrounding takes fixed when comparing multiple release intervals.
  const takes=Array.from({length:pool.length>1?pool.length:3},(_,variant)=>{
    const take=pool.length>1?0:variant;
    const common=[sample(base,'base',take)];
    if(hit)common.push(sample(hit[0],'hit',take,1,PEAK_RISE_DURATION),sample(hit[1],'hit',take));
    const extra=tail.flatMap((id,n)=>id===tail[n-1]?[]:[sample(id,'rest',take,id===tail[n+1]?2:1)]);
    const split=common.reduce((s,c)=>s+c.ms,0);
    const release=pool.length?releaseClip(pool[variant%pool.length]):null;
    const clips=release?[...common,release,...extra]:[...common,...extra];
    const pcm=Buffer.concat(clips.map(c=>c.bytes));
    const a=Buffer.concat([pcm.subarray(0,split*bytesMs),quiet]);
    const b=Buffer.concat([pcm,quiet]);
    assert.ok(a.subarray(0,split*bytesMs).equals(b.subarray(0,split*bytesMs)));
    // WAV exports are optional for the listener. The page contains every mix
    // as a native audio source, including the pre-cut short comparison.
    const stem='0'+(i+1)+(variant?'-t'+(variant+1):'');
    const near=Math.max(0,split-1000)*bytesMs;
    const sources={};
    for(const [key,data] of Object.entries({A:a,B:b,AB:Buffer.concat([a,b]),near:Buffer.concat([a.subarray(near),b.subarray(near)])})){
      const wav=wave(data);
      writeFileSync(out+'/'+stem+'-'+key+'.wav',wav);
      sources[key]=embeddedAudio(wav);
    }
    const peaks=Buffer.alloc(Math.ceil(pcm.length/bytesMs/4));
    for(let j=0;j<peaks.length;j++){
      let peak=0;
      const end=Math.min((j+1)*bytesMs*4,pcm.length);
      for(let k=j*bytesMs*4;k<end;k+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(k)));
      peaks[j]=Math.round(255*Math.sqrt(peak/32768));
    }
    return {stem,sources,split,commonCount:common.length,clips:clips.map(({bytes,...c})=>c),peaks:peaks.toString('base64')};
  });
  console.log(name,takes.map(t=>t.clips.map(c=>c.id+'@'+c.ms).join(' ')));
  return {name,note,takes,releaseCount:pool.length};
});
const html=readFileSync(new URL('./preview.html',import.meta.url),'utf8');
// Keep the first comparison playable even when scripts are disabled.
const first=scenarios[0].takes[0].sources.AB;
delete scenarios[0].takes[0].sources.AB;
const data=JSON.stringify({silence,scenarios}).replaceAll('<','\\u003c');
const page=html.replace(/<meta http-equiv="refresh"[^>]+>/,'').replace('/*FIRST*/',()=>first).replace('/*DATA*/',()=>data);
writeFileSync(out+'.html',page);
writeFileSync(out+'/index.html',page);
