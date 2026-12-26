// Run "node tools/reaction-lab/build.mjs" to refresh the standalone comparison after a data change.
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dataset,dedicated,stateNames,here,read,layoutConstants} from './data.mjs';

const fixed=dedicated(),rows=dataset(fixed);
async function page(entry,template,target,define={}){
const {outputFiles:[bundle]}=await build({
  absWorkingDir:fileURLToPath(here),entryPoints:['tools/reaction-lab/'+entry],write:false,
  format:'iife',bundle:true,minify:true,charset:'utf8',target:'es2022',define:{'import.meta.url':'document.baseURI',...define,
    __ROWS__:JSON.stringify(rows),__SPECIAL__:JSON.stringify(fixed),__PLAYER_STATES__:JSON.stringify(stateNames())},
  plugins:[layoutConstants,{name:'preview-only',setup(ctx){
    // No settings, audio, battle state, storage initialization or app boot code in the study.
    ctx.onLoad({filter:/[\\/]data[\\/]reactions\.ts$/},()=>{
      const source=read('src/data/reactions.ts');
      return {loader:'ts',contents:source.slice(source.indexOf('export const REACTION_UI'),source.indexOf('export const SILENT_REACTION'))};
    });
    ctx.onLoad({filter:/[\\/]ui[\\/]fonts\.ts$/},()=>({
      loader:'ts',contents:read('src/ui/fonts.ts').split('\n').find(s=>s.startsWith('export const GAME_FONT'))
    }));
  }}]
});
const html=read('tools/reaction-lab/'+template).replace('/*STYLE*/',()=>read('tools/reaction-lab/style.css'))
  .replace('/*APP*/',()=>bundle.text.replace(/<\/script/gi,'<\\/script'));
target=new URL('docs/outputs/'+target,here);
fs.writeFileSync(target,html);
console.log(rows.length,'definitions,',Buffer.byteLength(html),'bytes →',fileURLToPath(target));

}
await page('app.mjs','index.html','reaction-rule-lab.html');

// Use the same offline, cached envelope preparation as the game. No audio is embedded.
const {outputFiles:[motion]}=await build({absWorkingDir:fileURLToPath(here),entryPoints:['scripts/voice-motion.ts'],
  write:false,bundle:true,format:'esm',platform:'node',define:{'import.meta.url':JSON.stringify(import.meta.url)}});
const {attachMotion}=await import('data:text/javascript;base64,'+Buffer.from(motion.contents).toString('base64'));
const reviews=JSON.parse(read('src/data/voiceReview.json')),tracks=JSON.parse(read('src/data/voiceSilence.json')).tracks;
const voices=[];
for(const [name,review] of Object.entries(reviews)){
  const file=path.join(fileURLToPath(here),'assets/voice',name);
  if(!review.peaks?.some(c=>c.climax)||!fs.existsSync(file))continue;
  const cuts=review.peaks;
  attachMotion(file,tracks[name].sha256,cuts);
  for(const [i,cut] of cuts.entries())if(cut.motion)voices.push({name,index:i+1,...cut});
}
const portraits=fs.readdirSync(new URL('assets/image/character/',here)).filter(x=>x.endsWith('.png')).map(x=>x.slice(0,-4));
console.log(voices.length,'voice cuts,',portraits.length,'portraits');
const {outputFiles:[hover]}=await build({absWorkingDir:fileURLToPath(here),entryPoints:['tools/reaction-lab/hover-pools.mjs'],
  write:false,bundle:true,format:'esm',platform:'node',plugins:[{name:'offline-language',setup(ctx){
    ctx.onLoad({filter:/[\\/]models[\\/]userSettings\.ts$/},()=>({contents:"export const USER_SETTINGS={value:{language:'ja'}}"}));
  }}]});
const {pools}=await import('data:text/javascript;base64,'+Buffer.from(hover.contents).toString('base64'));
await page('preview.mjs','preview.html','reaction-playback.html',{__VOICES__:JSON.stringify(voices),
  __SILENT__:JSON.stringify(fixed.find(r=>r.scope==='SILENT_REACTION')),
  __PORTRAITS__:JSON.stringify(portraits),__HOVER_POOLS__:JSON.stringify(pools)});
