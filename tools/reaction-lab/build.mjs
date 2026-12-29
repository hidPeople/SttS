// Run "node tools/reaction-lab/build.mjs" to refresh the standalone comparison after a data change.
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dataset,dedicated,reactionAppearance,stateNames,here,read,layoutConstants} from './data.mjs';

// Share the form controls and simulation help, but ship only the relevant workspace.
function workspaceTemplate(template,embedded){
  return template.replace(/<!-- standalone -->([\s\S]*?)<!-- studio -->([\s\S]*?)<!-- end -->/g,
    (_,standalone,studio)=>embedded?studio:standalone);
}

// Importing this module from the editor must never write the fallback HTML files.
export async function renderStudy(kind,sources={}){
const embedded=!!kind;
const fixed=dedicated(sources),rows=dataset(fixed,sources,embedded);
const rules=sources['src/data/reactionRules.json']??read('src/data/reactionRules.json');
if(kind==='placement'){
  const changes=new Map(JSON.parse(rules).overrides.map(o=>[o.key,o]));
  for(const r of fixed){
    const o=changes.get(r.fixed.key);
    if(o)Object.assign(r.fixed,{bubble:o.bubble,cry:o.cry});
  }
}
const configPlugin={name:'reaction-config',setup(ctx){
  ctx.onLoad({filter:/[\\/]data[\\/]reactionRules\.json$/},()=>({loader:'json',contents:rules}));
}};
async function page(entry,template,target,define={}){
const {outputFiles:[bundle]}=await build({
  absWorkingDir:fileURLToPath(here),entryPoints:['tools/reaction-lab/'+entry],write:false,
  format:'iife',bundle:true,minify:true,charset:'utf8',target:'es2022',define:{__STUDIO__:String(embedded),'import.meta.url':'document.baseURI',...define,
    __ROWS__:JSON.stringify(rows),__SPECIAL__:JSON.stringify(fixed),__PLAYER_STATES__:JSON.stringify(stateNames(sources))},
  plugins:[configPlugin,layoutConstants,{name:'preview-only',setup(ctx){
    // No settings, audio, battle state, storage initialization or app boot code in the study.
    ctx.onLoad({filter:/[\\/]data[\\/]reactions\.ts$/},()=>{
      return {loader:'js',contents:reactionAppearance(sources)};
    });
    ctx.onLoad({filter:/[\\/]ui[\\/]fonts\.ts$/},()=>({
      loader:'ts',contents:read('src/ui/fonts.ts').split('\n').find(s=>s.startsWith('export const GAME_FONT'))
    }));
  }}]
});
const shell=workspaceTemplate(read('tools/reaction-lab/'+template),embedded)
  .replace('/*STYLE*/',()=>read('tools/reaction-lab/style.css'));
if(embedded){
  const assets=s=>s.replaceAll('../../assets/','/studio-assets/');
  return {html:assets(shell.replace('<script>/*APP*/</script>','<script src="./study.js"></script>')),js:assets(bundle.text)};
}
const html=shell.replace('/*APP*/',()=>bundle.text.replace(/<\/script/gi,'<\\/script'));
target=new URL('docs/outputs/'+target,here);
fs.writeFileSync(target,html);
console.log(rows.length,'definitions,',Buffer.byteLength(html),'bytes →',fileURLToPath(target));

}
if(kind!=='placement'){
  const lab=await page('app.mjs','index.html','reaction-rule-lab.html');
  if(embedded)return lab;
}

// Use the same offline, cached envelope preparation as the game. No audio is embedded.
// A data: bundle has no filesystem location. Preserve the original scripts directory.
const motionEntry=new URL('scripts/voice-motion.ts',here);
const {outputFiles:[motion]}=await build({absWorkingDir:fileURLToPath(here),entryPoints:[fileURLToPath(motionEntry)],
  write:false,bundle:true,format:'esm',platform:'node',define:{'import.meta.url':JSON.stringify(motionEntry.href)}});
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
const {outputFiles:[hover]}=await build({absWorkingDir:fileURLToPath(here),entryPoints:['tools/reaction-lab/hover-pools.mjs'],
  write:false,bundle:true,format:'esm',platform:'node',plugins:[configPlugin,{name:'offline-language',setup(ctx){
    ctx.onLoad({filter:/[\\/]models[\\/]userSettings\.ts$/},()=>({contents:"export const USER_SETTINGS={value:{language:'ja'}}"}));
  }}]});
const {pools}=await import('data:text/javascript;base64,'+Buffer.from(hover.contents).toString('base64'));
return page('preview.mjs','preview.html','reaction-playback.html',{__VOICES__:JSON.stringify(voices),
  __SILENT__:JSON.stringify(fixed.find(r=>r.scope==='SILENT_REACTION')),
  __PORTRAITS__:JSON.stringify(portraits),__HOVER_POOLS__:JSON.stringify(pools)});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await renderStudy();
