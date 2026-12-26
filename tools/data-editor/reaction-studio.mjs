import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {reactionFiles} from './transaction.mjs';
import {renderStudy} from '../reaction-lab/build.mjs';
import {dedicated,read,stateNames,here} from '../reaction-lab/data.mjs';
import {tuningFields,switches} from '../../src/models/reactionTuning.mjs';
import {reactionStyles,cryNames} from './public/reaction-labels.js';
import {hash} from './schema.mjs';

export const kind=file=>file===reactionFiles[0]?'rules':file===reactionFiles[1]?'placement':undefined;
let model;
async function rulesModule(names){
    const {outputFiles:[file]}=await build({absWorkingDir:fileURLToPath(here),entryPoints:['tools/reaction-lab/rules.mjs'],bundle:true,write:false,format:'esm',
        define:{__PLAYER_STATES__:names}});
    return import('data:text/javascript;base64,'+Buffer.from(file.contents).toString('base64'));
}
const ranges=[
    ...tuningFields,...Object.entries({
        scale:[30,100],transparent:[0,100],hold:[300,8000],keep:[1,12],delay:[-300,700],left:[0,120],right:[185,500],top:[96,220],
        bottom:[305,720],face:[0,135],faceUp:[0,110],body:[0,160],horizontalBodyScale:[0,160],log:[0,70],moveMs:[0,600],
        bodyGuard:[0,100],batchBodyGuard:[0,100],spillLeft:[0,90],spillRight:[0,90],spillTop:[0,90],spillBottom:[0,90],stillMs:[0,1500]
    }).map(([id,range])=>[id,id,...range,1])
];
export async function checkReaction(file,value,sources={}){
    if(kind(file)==='placement'){
        const s=value.placement;
        if(value.format!=='stts-reaction-placement'||value.version!==1||!s)throw Error('配置設定の形式が不正です。');
        for(const [id,label,min,max,step] of ranges){
            if(!Number.isFinite(s[id])||s[id]<min||s[id]>max||step>=1&&!Number.isInteger(s[id]))throw Error(label+' は '+min+'～'+max+' で指定してください。');
        }
        if(s.batchJoinMinMs>s.batchJoinMaxMs)throw Error('背面の連結・最短が最長を超えています。');
        for(const id of [...switches,'join','after','behind','split','behindUsesSpill','behindSameRight','behindIgnoreLog','ignorePrevious'])
            if(typeof s[id]!=='boolean')throw Error(id+' のオン・オフが必要です。');
        for(const [id,options] of Object.entries({life:['seconds','count','keep'],movement:['common','follow','forecast'],
            horizontalBody:['overlapVac','split'],hoverPolicy:['overlap','new','move','hide']}))
            if(!options.includes(s[id]))throw Error(id+' の選択が不正です。');
        return value;
    }
    if(kind(file)!=='rules')throw Error('吹き出し設定ファイルを選んでください。');
    const names=JSON.stringify(stateNames(sources));
    if(model?.names!==names)model={names,module:rulesModule(names)};
    const {validPlan,importPatch,gamePatch}=await model.module;
    const rows=dedicated(sources);
    let state;
    try{
        state=importPatch(value,{plans:[],index:0,scene:'追加なし'},rows);
    }
    catch{throw Error('専用台詞の参照先またはルール形式が変更されています。吹き出しルールを開き直して参照先を確認してください。')}
    if(!validPlan(state.plans[state.index],reactionStyles,{normal:'通常',...cryNames}))throw Error('枠、輪郭、条件の指定を確認してください。');
    return gamePatch(state.plans[state.index],rows);
}

// Cache only the last bundle per page. TS drafts are parsed for dialogue, never executed in Node.
const cache=new Map();
export async function studioPage(file,sources){
    const type=kind(file);
    if(!type)throw Error('未対応の比較画面です。');
    const files=[...reactionFiles,...['reactions','flavorCatalog','cards','playerStates','characterPortraits'].map(id=>'src/data/'+id+'.ts')];
    const key=hash(JSON.stringify(files.map(f=>sources[f]??read(f))));
    let page=cache.get(type);
    if(page?.key!==key){
        page={key,promise:renderStudy(type,sources)};
        cache.set(type,page);
    }
    try{await page.promise}catch(error){if(cache.get(type)===page)cache.delete(type);throw error}
    return {url:'/reaction-studio/'+type+'/'+key+'/index.html'};
}
export async function serveStudio(root,url,res){
    if(url.pathname.startsWith('/reaction-studio/')){
        const [,,type,key,part]=url.pathname.split('/');
        const page=cache.get(type);
        if(!page||page.key!==key||!['index.html','study.js'].includes(part)){res.writeHead(404);res.end();return true}
        const {html,js}=await page.promise;
        res.writeHead(200,{'Cache-Control':'no-store','Content-Type':(part==='study.js'?'text/javascript':'text/html')+'; charset=utf-8',
            'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'self'"});
        res.end(part==='study.js'?js:html);return true;
    }
    if(!url.pathname.startsWith('/studio-assets/'))return false;
    const relative=decodeURIComponent(url.pathname.slice('/studio-assets/'.length));
    const mime={'.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.mp3':'audio/mpeg'}[path.extname(relative).toLowerCase()];
    const base=path.join(root,'assets');
    const actual=mime&&await fs.realpath(path.join(base,relative)).catch(()=>null);
    if(!actual||!actual.startsWith(base+path.sep)){res.writeHead(404);res.end();return true}
    res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-cache'});
    res.end(await fs.readFile(actual));return true;
}
