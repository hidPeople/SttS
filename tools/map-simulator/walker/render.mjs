import {readFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {clips,cutPaper} from './rig.mjs';
import {idleFrames,idleMs,resting,routeSteps,gaitAt,footPose,unit} from './sequence.mjs';
import {along,curve} from '../road-curve.mjs';

const path=file=>fileURLToPath(new URL(file,import.meta.url));
const out=file=>path('../../../docs/outputs/map-walker/'+file);
const parts=await Promise.all([1,2,3,4,5,7,8,9].map(async id=>({
  input:await readFile(path('../../../assets/image/map/walker/'+id+'.png')),left:(id-1)%3*320,top:Math.floor((id-1)/3)*320,id
})));
const images=parts.map(({input,id})=>`<image id="part${id}" width="320" height="320" xlink:href="data:image/png;base64,${input.toString('base64')}"/>`).join('');
async function frame(state,size){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}" viewBox="0 0 1536 1536">
  <defs>${images}${clips}</defs>${cutPaper(state)}</svg>`;
  const photo=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  const raw={width:size,height:size,channels:4};
  const mask=await sharp(photo,{raw}).extractChannel(3).raw().toBuffer();
  const alpha=await sharp(mask,{raw:{...raw,channels:1}}).greyscale()
    .erode(Math.round(size/125)).blur(size/720+.25).raw().toBuffer();
  const fill=Buffer.alloc(size*size*4);
  for(let i=0;i<alpha.length;i++)fill.writeUInt32BE(0xffedcf00+alpha[i],i*4);
  return sharp(fill,{raw}).composite([{input:photo,raw}]).png().toBuffer();
}

const arc=curve('side',{x:0,y:0},{x:418,y:0});
const plan=routeSteps(arc,arc,1.13);
const walk=t=>footPose(gaitAt(plan,t),arc,1.13);

// A ruler on the ground moves in world coordinates, independently of the shoes.
async function groundPreview(input,t){
  const x=along(arc,gaitAt(plan,t).p).x;
  const offset=(x*288/(1536*unit*1.13))%96;
  const marks=Array.from({length:18},(_,i)=>{
    const px=20+i*24-offset;
    return `<path d="M${px} 276v${i%4?6:12}" stroke="${i%4?'#988193':'#ffc884'}" stroke-width="2"/>`;
  }).join('');
  const ruler=`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="304">
    <rect width="360" height="304" fill="#302838"/><rect y="275" width="360" height="29" fill="#49394a"/>
    <path d="M0 275h360" stroke="#ccabb2" stroke-width="2"/>${marks}</svg>`;
  return sharp(Buffer.from(ruler)).composite([{input,left:36,top:0}]).png().toBuffer();
}

if(process.argv.includes('--sample')){
  await mkdir(path('../../../.codex-work/map-walker-01/'),{recursive:true});
  for(const [name,state] of [['idle0',resting(0)],... [2,2.5,3,3.5].map(i=>['step'+i,walk(i/(plan.steps+1))])]){
    await sharp(await frame(state,512)).toFile(path('../../../.codex-work/map-walker-01/'+name+'.png'));
  }
}else{
  await mkdir(out(''),{recursive:true});
  await sharp({create:{width:960,height:960,channels:4,background:'#0000'}})
    .composite(parts.map(({input,left,top})=>({input,left,top})))
    .webp({lossless:true}).toFile(path('../../../assets/sprite/map/steps.webp'));
  await sharp(await frame(resting(0),1024)).toFile(out('idle.png'));
  const frames=[],delay=[];
  const n=Math.round(plan.duration/30);
  for(let i=0;i<idleFrames+n;i++){
    const state=i<idleFrames?resting(i/idleFrames):walk((i-idleFrames)/n);
    frames.push(await sharp(await frame(state,576)).resize(288).png().toBuffer());
    delay.push(i<idleFrames?idleMs:30);
  }
  await sharp(frames,{join:{animated:true}}).gif({loop:0,delay,effort:4,dither:.3}).toFile(out('preview.gif'));
  const proof=[];
  for(let i=0;i<=n;i++)proof.push(await groundPreview(i===n?frames[0]:frames[idleFrames+i],i/n));
  await sharp(proof,{join:{animated:true}}).gif({loop:0,delay:proof.map((_,i)=>!i||i===n?450:60),effort:4,dither:.3})
    .toFile(out('contact.gif'));
}
