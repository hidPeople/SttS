// Shared by the comparison page and the game asset exporter.
import assert from 'node:assert/strict';
import {rate,makeSound,mixSigil,emphasizeBeats} from './sounds.mjs';

const samples=ms=>Math.round(rate*ms/1000);
export const end=samples(290);
const fade=samples(244);
function fadeOut(i,start,stop){
  return .5+.5*Math.cos(Math.PI*Math.max(0,Math.min(1,(i-start)/(stop-start))));
}
const dry=makeSound('blackLove',0,{dryHeartbeat:true});
const pulse=emphasizeBeats(Buffer.from(dry),dry);
const reference={sigil:mixSigil({tailOnly:true}),black:makeSound('blackLove',0)};
const extract=pcm=>Float64Array.from({length:end},(_,i)=>pcm.readInt16LE(i*2)*fadeOut(i,fade,end));
const original=extract(pulse);
const energy=a=>a.reduce((sum,x)=>sum+x*x,0);
export const tails=Object.fromEntries(Object.entries(reference).map(([id,pcm])=>[id,pcm.subarray(2*end).toString('base64')]));

// D++ has a fundamental and a softer overtone on each beat. Keep the same first beat,
// the original normalization and the +5 dB accent for every comparison.
const firstLayers=[[0,166,154,58,1,14,3.6,4],[0,105,298,115,.21,11,4,4]];
const render=beats=>extract(makeSound('blackLove',0,{dryHeartbeat:true,beats}));
const first=render(firstLayers);
function heartbeat(gap){
  const start=samples(gap);
  const base=[gap,182,133,55,.79,15,3.5,4];
  const pair=harmonic=>render([firstLayers[0],base,firstLayers[1],harmonic]);
  const normal=pair([gap,110,262,111,.17,12,4,4]);
  const gain=Math.sqrt(energy(original)/energy(normal));
  // Match the pitch curve exactly at twice the fundamental without removing the overtone.
  const sound=pair([gap,182,266,110,.15,15,5.8,4]);
  assert.deepEqual(sound.subarray(0,start),first.subarray(0,start));
  const accent=10**(5/20)-1;
  for(let i=start;i<end;i++)sound[i]+=(sound[i]-first[i])*accent;
  return sound.map(x=>x*gain);
}

// D: delay (ms), pitch from/to (Hz), rise and decay (ms), relative level.
export const fullHeartbeatLayers=[[1,226,144,7,25,.52],[4,345,208,5,19,.42],[8,480,285,4,12,.28],[13,151,93,8,23,.26]];
function layerHeart(base,gap,layers){
  const mix=base.slice();
  // Match the original energy separately on either side of the second onset.
  // Both the first beat and D++'s heavier second beat keep their original weight.
  for(const [start,stop,pitch] of [[0,samples(gap),1],[samples(gap),end,.91]]){
    const part=base.subarray(start,stop);
    const peak=Math.max(...part.map(Math.abs));
    for(const [delay,from,to,attack,decay,level] of layers){
      let phase=0;
      const begin=start+samples(delay);
      for(let i=begin;i<stop;i++){
        const t=1000*(i-begin)/rate;
        const frequency=to+(from-to)*Math.exp(-t/(decay*.84));
        phase+=2*Math.PI*pitch*frequency/rate;
        const rise=Math.sin(Math.min(1,t/attack)*Math.PI/2)**2;
        const fade=Math.sin(Math.min(1,(stop-i)/samples(24))*Math.PI/2)**2;
        mix[i]+=peak*level*rise*Math.exp(-t/decay)*fade*Math.sin(phase);
      }
    }
    const scale=Math.sqrt(energy(part)/energy(mix.subarray(start,stop)));
    // Ease in the new level to keep the previous beat's decay continuous.
    for(let i=start;i<stop;i++){
      const edge=Math.min(1,(i-start)/samples(4),(stop-i)/samples(6));
      mix[i]=base[i]+(mix[i]*scale-base[i])*Math.sin(edge*Math.PI/2)**2;
    }
    assert.ok(Math.abs(10*Math.log10(energy(mix.subarray(start,stop))/energy(part)))<.15);
  }
  return mix;
}

// Isolate the swipe from the original BlackLove mix. Sigil fades it out at 150–195 ms.
// Preserve the resonance and rejoin the unmodified tail without a hard cut.
function swipe(id,i){
  if(i<samples(109))return 0;
  const noise=reference.black.readInt16LE(i*2)-pulse.readInt16LE(i*2);
  return noise*(id==='sigil'?1.12*fadeOut(i,samples(150),samples(195)):fadeOut(i,samples(265),end));
}

export function renderHeartbeat(gap,layers=fullHeartbeatLayers){
  const dryHeart=heartbeat(gap);
  const sound=layers.length?layerHeart(dryHeart,gap,layers):dryHeart;
  const result={};
  for(const [id,ref] of Object.entries(reference)){
    const pcm=Buffer.from(ref);
    for(let i=0;i<end;i++){
      const delta=(sound[i]-original[i])*(id==='sigil'?1.12:1);
      pcm.writeInt16LE(Math.round(ref.readInt16LE(i*2)+delta-swipe(id,i)),i*2);
    }
    assert.deepEqual(pcm.subarray(2*end),ref.subarray(2*end));
    const peak=Math.max(...Array.from({length:pcm.length/2},(_,i)=>Math.abs(pcm.readInt16LE(i*2))))/32768*(id==='sigil'?1.65:1);
    assert(peak<.9);
    result[id]=pcm;
  }
  return result;
}
