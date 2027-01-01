import {conversationVoiceCatalog} from './voice-review.mjs';
import path from 'node:path';
import fs from 'node:fs/promises';

// Build the isolated preview only on demand. Never evaluate a draft as JS.
// Keep large artwork out of the bundle and serve only imported assets.
export async function motionBundle(root){
  const {build}=await import('vite');
  const files=new Map();
  const base=path.join(root,'assets')+path.sep;
  const result=await build({
    root,configFile:false,publicDir:false,logLevel:'error',
    plugins:[{
      name:'editor-map-assets',enforce:'pre',
      transform(code,id){
        if(!id.endsWith('.ts')||!id.includes('/src/'))return;
        return code.replace(/new URL\('([^']+)', import.meta.url\).href/g,(raw,asset)=>{
          const file=path.resolve(path.dirname(id),asset);
          if(!file.startsWith(base)||!(/\.(png|webp|jpg|jpeg|ttf|otf)$/i.test(file)))return raw;
          const url='/map-motion/asset/'+files.size+path.extname(file);
          files.set(url,file);return JSON.stringify(url);
        });
      },
      resolveId(id){
        if(id==='virtual:voice-index')return '\0preview-head-cuts';
        if(id==='phaser')return '\0preview-phaser';},
      async load(id){
        if(id==='\0preview-head-cuts'){
          const tracks=await conversationVoiceCatalog(root);
          const cuts=Object.fromEntries(Object.entries(tracks).filter(([,v])=>v.headTouch.length)
            .map(([file,{headTouch,sha256}])=>[file,{headTouch,sha256}]));
          return 'export default '+JSON.stringify(cuts);
        }
        if(id==='\0preview-phaser')return 'export default window.Phaser';
        const file=path.resolve(id.split('?')[0]);
        if(!file.startsWith(base)||!(/\.(png|webp|jpg|jpeg|ttf|otf|mp3)$/i.test(file)))return;
        const url='/map-motion/asset/'+files.size+path.extname(file);
        files.set(url,file);
        return 'export default '+JSON.stringify(url);
      },
    }],
    build:{target:'es2022',write:false,minify:false,assetsInlineLimit:0,
      rollupOptions:{input:path.resolve(root,'tools/data-editor/map-motion-entry.js'),output:{inlineDynamicImports:true}}},
  });
  const code=result.output.find(x=>x.type==='chunk').code;
  return {code,files};
}

let pending;
export async function serveMapMotion(root,url,res){
  if(!url.pathname.startsWith('/map-motion/'))return false;
  function send(type,data){
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'self'"});
    res.end(data);return true;
  }
  if(url.pathname==='/map-motion/')return send('text/html; charset=utf-8',`<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{display:block;width:100%!important;height:auto!important}</style>
    <script src="phaser.js"></script><script type="module" src="preview.js"></script>`);
  if(url.pathname==='/map-motion/phaser.js')return send('text/javascript',await fs.readFile(path.join(root,'node_modules/phaser/dist/phaser.min.js')));
  const {code,files}=await (pending??=motionBundle(root).catch(e=>{pending=null;throw e;}));
  if(url.pathname==='/map-motion/preview.js')return send('text/javascript; charset=utf-8',code);
  const file=files.get(url.pathname);
  if(!file)return false;
  const mime={png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',ttf:'font/ttf',otf:'font/otf',mp3:'audio/mpeg'};
  return send(mime[path.extname(file).slice(1)],await fs.readFile(file));
}
