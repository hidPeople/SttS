import { build } from 'esbuild';
import { readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here=new URL('./',import.meta.url);
const dir=fileURLToPath(here);
const read=filename=>readFile(new URL(filename,here),'utf8');
export async function loadModule(filename){
  const out=await build({absWorkingDir:dir,entryPoints:[filename],platform:'node',bundle:true,format:'esm',write:false});
  return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
}
export async function gameData(){
  const {ENEMY_DEFINITIONS,ENCOUNTER_RULES}=await loadModule('../../src/data/enemies.ts');
  const {PLAYER_DEFINITION:p}=await loadModule('../../src/data/player.ts');
  const enemies=Object.values(ENEMY_DEFINITIONS).filter(e=>e.stages.includes(1))
    .map(({id,name,threat,stages,isGiant})=>({id,name:name.ja,threat,stages,isGiant}));
  // A fixed giant is a stand-in for a future boss definition.
  return {enemies,rules:ENCOUNTER_RULES,stage:1,maxHp:p.maxHp,energy:p.maxEnergy,boss:['slimeColony']};
}
export async function page(theatre=false,stone=false){
  const data=await gameData();
  const result=await build({absWorkingDir:dir,entryPoints:[stone?'stone-study.mjs':theatre?'theatre.mjs':'app.mjs'],write:false,format:'iife',bundle:true,
    charset:'utf8',target:'es2022',define:{
      __GAME__:JSON.stringify(data),__THEATRE__:JSON.stringify(theatre),
      __BRUSH__:JSON.stringify(theatre?'data:image/webp;base64,'+(await readFile(new URL('../../assets/ui/crayon-coverage.webp',here))).toString('base64'):'')
    },minify:true});
  let html=await read('index.html'),css=await read('style.css');
  if(theatre){
    html=html.replace('探索マップ・シミュレーター','探索マップ・美術比較').replace('<body>','<body class="showcase">'+await read('theatre.html'));
    css+='\n'+await read('theatre.css');
    if(stone){
      html=html.replace('探索マップ・美術比較','第一層 ｜ 石牢の地形比較');
      css+='\n'+await read('stone-study.css');
    }
  }
  return html.replace('/* styles */',()=>css)
    .replace('/* app */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const rest=process.argv.includes('--rest');
  const cells=process.argv.includes('--cells');
  const traps=process.argv.includes('--traps');
  const stone=process.argv.includes('--stone');
  const theatre=stone||process.argv.includes('--theatre');
  const file='../../docs/outputs/'+(cells?'map-cells':rest?'map-rest':traps?'map-traps':stone?'map-stone':theatre?'map-theatre':'map-simulator')+'.html';
  let html;
  if(traps||rest||cells){
    const study=cells?'cell-study':rest?'rest-study':'trap-study';
    const result=await build({absWorkingDir:dir,entryPoints:[study+'.mjs'],write:false,format:'iife',bundle:true,
      charset:'utf8',target:'es2022',minify:true});
    html=(await read(study+'.html')).replace('/* app */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
  }else html=await page(theatre,stone);
  if(process.argv.includes('--check')){
    if(html.replaceAll('\r','')!==(await read(file)).replaceAll('\r','')) throw Error('マップシミュレーターを再生成してください。');
  } else await writeFile(new URL(file,here),html);
  console.log('OK',file);
}
