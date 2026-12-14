// node tools/audio/ui-card-se/water-depth.mjs
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {wetRows} from './wet.mjs';
import {rate,makeSound} from './sounds.mjs';

const modes=[
  {name:'元音',code:'original'},
  {name:'低め',code:'low',pitch:.76},
  {name:'こもり',code:'soft',muffle:1510},
  {name:'低め＋こもり',code:'deep',pitch:.68,muffle:1030},
];
const output=new URL('../../../docs/outputs/water-depth.html',import.meta.url);
const from=new URL('water-depth.html',import.meta.url);
const temp=mkdtempSync(join(tmpdir(),'stts-water-'));
const file=join(temp,'take.mp3');
const ffmpeg=(args,input)=>execFileSync('ffmpeg',['-v','error','-nostdin',...args],{input,windowsHide:true});
const rows=[];
function encode(pcm,code){
  ffmpeg(['-f','s16le','-ac','1','-ar',String(rate),'-i','pipe:0','-c:a','libmp3lame','-b:a','160k','-write_xing','1',file],pcm);
  try{
    const src=readFileSync(file).toString('base64');
    const b=ffmpeg(['-i',file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1']);
    const data=new Float32Array(b.buffer,b.byteOffset,b.length/4);
    assert(data.length>=pcm.length/2 && data.length-pcm.length/2<1152,code+' duration');
    let peak=0,signal=0,error=0,difference=0,prev=0,power=0,top=0;
    const interval=Math.round(rate*.04);
    const samples=new Array(72).fill(0);
    for(let i=0;i<data.length;i++){
      const x=data[i],original=i<pcm.length/2?pcm.readInt16LE(i*2)/32768:0;
      signal+=x*x;error+=(original-x)**2;difference+=(x-prev)**2;prev=x;
      power+=x*x-(i<interval?0:data[i-interval]**2);top=Math.max(top,power);
      const k=Math.floor(i*samples.length/data.length);
      samples[k]=Math.max(samples[k],Math.abs(x));
      peak=Math.max(peak,Math.abs(x));
    }
    assert(peak>.01 && peak<.8 && error<signal*.2,code+' invalid peak or alignment');
    const wave=samples.map(v=>Math.round(100*(v/peak)**.73));
    return {code,src,wave,brightness:Math.sqrt(difference/signal),level:10*Math.log10(top/interval)};
  }finally{unlinkSync(file)}
}

try{
  for(const [id,group,...variants] of wetRows){
    for(const [i,[title,ms]] of variants.slice(0,4).entries()){
      const key=id+'-'+'ABCD'[i];
      const audio=modes.map(tone=>encode(makeSound(id,i,{wetTone:tone}),key+'-'+tone.code));
      for(const result of audio.slice(1)){
        assert(result.brightness<audio[0].brightness,key+' unchanged tone');
        assert(Math.abs(result.level-audio[0].level)<1.5,key+' level mismatch');
      }
      rows.push({key,group,title,ms,audio});
    }
    console.log(group,rows.length*4+' / 192');
  }
}finally{rmdirSync(temp)}
assert.equal(rows.length,48);
const html=readFileSync(from,'utf8').replace('/*AUDIO*/',()=>JSON.stringify({modes,rows})).replaceAll('\r\n','\n');
new Function(html.split('<script>')[1].split('</script>')[0]);
writeFileSync(output,html);
console.log('Verified and embedded 192 MP3s in '+output.href);
