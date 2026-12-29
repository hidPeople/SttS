// node tools/audio/ui-card-se/heartbeat.mjs — audition only, no game asset writes.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {rate} from './sounds.mjs';
import {end,fullHeartbeatLayers,renderHeartbeat,tails} from './heartbeatSound.mjs';

const gaps=[160,180,200];
// Per resonance: delay (ms), pitch from/to (Hz), rise and decay (ms), relative level.
// Short damped tones share one attack rather than turning into distinct additional beats.
const variants=[
  {name:'なめらか',detail:'従来の D++ を基準に'},
  {name:'胸の奥',detail:'低い響きと丸い中音を重ねる',
    layers:[[2,114,68,9,35,.58],[5,238,142,6,22,.35]]},
  {name:'二重の鼓動',detail:'高さの違う響きを少し遅らせる',
    layers:[[9,211,119,5,27,.57],[17,319,189,4,14,.29]]},
  {name:'弁の響き',detail:'短い高音から低く沈む',
    layers:[[0,418,252,2.5,10,.41],[6,286,160,4,16,.48],[8,176,86,9,26,.32]]},
  {name:'厚みのある鼓動',detail:'中音を軸に大小の響きを重ねる',
    layers:fullHeartbeatLayers},
];
const takes=[];
const grid=variants.map(({name,detail,layers})=>gaps.map(gap=>{
  const take={name,detail,gap};
  for(const [id,pcm] of Object.entries(renderHeartbeat(gap,layers??[]))){
    take[id]=pcm.subarray(0,2*end).toString('base64');
  }
  return takes.push(take)-1;
}));
for(const id of Object.keys(tails)){
  assert.equal(new Set(takes.map(t=>t[id])).size,takes.length);
}
const html=readFileSync(new URL('./heartbeat.html',import.meta.url),'utf8')
  .replace('/*DATA*/',()=>JSON.stringify({rate,takes,tails,grid,gaps}));
new Function(html.split('<script>')[1].split('</script>')[0]);
const folder=new URL('../../../docs/outputs/',import.meta.url);
mkdirSync(folder,{recursive:true});
writeFileSync(new URL('heartbeat.html',folder),html);
