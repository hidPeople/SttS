// Run "node tools/reaction-lab/build.mjs" to refresh the standalone comparison after a data change.
import {build} from 'esbuild';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dataset,dedicated,stateNames,here,read} from './data.mjs';

const fixed=dedicated(),rows=dataset(fixed);
const {outputFiles:[bundle]}=await build({
  absWorkingDir:fileURLToPath(here),entryPoints:['tools/reaction-lab/app.mjs'],write:false,
  format:'iife',bundle:true,minify:true,charset:'utf8',target:'es2022',define:{
    __ROWS__:JSON.stringify(rows),__SPECIAL__:JSON.stringify(fixed),__PLAYER_STATES__:JSON.stringify(stateNames())},
  plugins:[{name:'preview-only',setup(ctx){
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
const html=read('tools/reaction-lab/index.html').replace('/*STYLE*/',()=>read('tools/reaction-lab/style.css'))
  .replace('/*APP*/',()=>bundle.text.replace(/<\/script/gi,'<\\/script'));
const target=new URL('docs/outputs/reaction-rule-lab.html',here);
fs.writeFileSync(target,html);
console.log(rows.length,'definitions,',Buffer.byteLength(html),'bytes →',fileURLToPath(target));
