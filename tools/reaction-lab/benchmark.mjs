// Run from the project root with node tools/reaction-lab/benchmark.mjs.
// Offscreen CPU Canvas timing only. No Phaser, gameplay, screenshots or UI interaction.
import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,openSync,closeSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const browser=process.env.CHROMIUM_PATH??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const {outputFiles:[bundle]}=await build({stdin:{resolveDir:process.cwd(),contents:`
  import {reactionLayers,reactionPainter} from './src/ui/reactionArt.ts';
  import {REACTION_UI,REACTION_SHAPES} from './src/data/reactions.ts';
  import {reactionStyles} from './tools/data-editor/public/reaction-labels.js';
  window.measure=()=>{
    const canvas=document.createElement('canvas');
    canvas.width=480;canvas.height=540;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}),paper=document.querySelector('img');
    ctx.scale(.9,.9);ctx.translate(24,64);
    const rows=[];
    const median=a=>+a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toFixed(2);
    const layer=reactionLayers(__LIGHT__?1:2);
    const flush=()=>ctx.getImageData(0,0,1,1);
    const sample=(id,pair,seed)=>{
      const start=performance.now();
      const art=reactionPainter(ctx,[paper],id,true,'あいうえお！ かきくけこ！',REACTION_UI.fontSize,35,317,
        layer,{...REACTION_SHAPES[id].cry,transparency:15,textTransparency:0},undefined,REACTION_UI,seed,
        {vertical:true,automatic:true,light:__LIGHT__,cry:'double',link:pair?'さしすせそ！ たちつてと！':undefined,joinDelay:160},ctx);
      const draw=t=>{ctx.clearRect(-24,-64,534,598);art.draw(t)};
      draw(235);flush();
      const mid=performance.now();
      for(let j=0;j<12;j++)draw(270+105*j);
      flush();
      return [mid-start,(performance.now()-mid)/12];
    };
    const values={};
    for(let n=0;n<4;n++)for(const id of Object.keys(reactionStyles)) {
      const times=[...sample(id,false,n+12),...sample(id,true,n+12)];
      if(n)(values[id]??=[]).push(times);
    }
    for(const [id,items] of Object.entries(values))rows.push([id,...items[0].map((_,i)=>median(items.map(x=>x[i])))]);
    return rows;
  };
`},write:false,bundle:true,format:'iife',define:{'import.meta.url':'document.baseURI',__LIGHT__:JSON.stringify(process.argv.includes('--light'))}});
const root=resolve(tmpdir()),dir=mkdtempSync(join(root,'stts-reaction-bench-'));
try {
  const file=join(dir,'measure.html');
  const embed=file=>readFileSync(file).toString('base64');
  writeFileSync(file,`<!doctype html><meta charset="utf-8"><img hidden src="data:image/webp;base64,${embed('assets/ui/menu-paper.webp')}">
    <script>${bundle.text.replace(/<\/script/gi,'<\\/script')}
    onload=()=>{try {
      const font=new FontFace('KeiJi',Uint8Array.from(atob('${embed('assets/font/Kei_Ji-P.ttf')}'), c=>c.charCodeAt(0)));
      document.fonts.add(font);
      document.body.textContent='RESULT'+JSON.stringify(measure());
    }catch(e){document.body.textContent='ERROR'+e.stack}}</script>`);
  const out=join(dir,'result'),fd=openSync(out,'w');
  const result=spawnSync(browser,['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
    '--disable-extensions','--user-data-dir='+join(dir,'profile'),'--dump-dom',pathToFileURL(file).href],
    {windowsHide:true,stdio:['ignore',fd,'pipe'],encoding:'utf8',timeout:180000});
  closeSync(fd);
  result.stdout=readFileSync(out,'utf8');
  const data=result.stdout?.match(/<body>RESULT([^<]+)/);
  if(!data)throw result.error??Error([result.status,result.stdout?.slice(0,100),result.stdout?.slice(-160),result.stderr?.slice(0,300)].join('\n'));
  console.log('style,singleFirstMs,singleFrameMs,pairFirstMs,pairFrameMs');
  for(const row of JSON.parse(data[1]))console.log(row.join(','));
}finally{
  if(dirname(dir)===root)rmSync(dir,{recursive:true,force:true,maxRetries:5});
}
