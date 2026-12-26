import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,realpathSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {reactionFiles,safeFile,Transactions} from '../transaction.mjs';
import {checkReaction,studioPage,serveStudio} from '../reaction-studio.mjs';
import {dedicated,dataset,layoutConstants} from '../../reaction-lab/data.mjs';
import {batchDelay,canJoin,lightArt,settleMs,frameMs} from '../../../src/models/reactionTuning.mjs';

const [rules,placement]=reactionFiles;
const read=file=>JSON.parse(readFileSync(file,'utf8'));
test('the two game JSON files survive round trips and invalid timing cannot be applied',async()=>{
    for(const file of reactionFiles)assert.deepEqual(await checkReaction(file,read(file)),read(file));
    const value=read(placement),s=value.placement;
    assert.equal(lightArt(s,2,false,false),true);
    assert.equal(lightArt(s,2,true,false),false);
    assert.equal(lightArt(s,3,false,false),false);
    assert.equal(lightArt(s,null,false,false),false);
    assert.equal(batchDelay(s,1),90);
    assert.equal(batchDelay(s,9999),180);
    assert.equal(settleMs(s,true,true,1200),0);
    assert.equal(frameMs(s,true,0),1000/15);
    s.joinWindowMs=200;
    assert.ok(canJoin(s,200,false));
    assert.ok(!canJoin(s,201,false));
    s.joinAcross=false;
    assert.ok(!canJoin(s,20,false,null,4));
    assert.ok(canJoin(s,20,false,4,3));
    s.batchJoin=false;
    assert.ok(!canJoin(s,200,true));
    s.batchJoinMinMs=s.batchJoinMaxMs+10;
    await assert.rejects(checkReaction(placement,value),/最短/);
    s.batchArtFps=0;
    await assert.rejects(checkReaction(placement,value),/背面の枠/);
});

test('special overrides reach every line, including repeated strings and card-specific hover lines',async()=>{
    const rows=dedicated(),config=read(rules);
    config.overrides=rows.map(({fixed:{key}},i)=>({key,bubble:i%2?'wing':'cloud',cry:i%2?'lean':'sharp'}));
    const canonical=await checkReaction(rules,config);
    const output=await build({stdin:{resolveDir:process.cwd(),contents:
        "import * as r from './src/data/reactions.ts';import {GLOBAL_FLAVORS as g} from './src/data/flavorCatalog.ts';import {CARD_DEFINITIONS as cards} from './src/data/cards.ts';import {FLAVOR_EVENTS as ev} from './src/models/types.ts';export {r,g,cards,ev};"},
        platform:'node',bundle:true,format:'esm',write:false,plugins:[{name:'overrides',setup(b){
            b.onLoad({filter:/reactionRules\.json$/},()=>({loader:'json',contents:JSON.stringify(canonical)}));
            b.onLoad({filter:/userSettings\.ts$/},()=>({contents:"export const USER_SETTINGS={value:{language:'ja'}}"}));
        }}]});
    const {r,g,cards,ev}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'));
    for(const o of canonical.overrides){
        let candidates;
        if(o.file==='reactions.ts'){
            const rules=r.REACTION_TABLES[o.scope]??[r[o.scope]];
            candidates=rules.flatMap(rule=>[...rule.quotes,...(rule.gagged??[])]).filter(line=>line.ja===o.text);
        }else{
            const entries=o.file==='cards.ts'?Object.values(cards).find(c=>'カード固有・'+c.name.ja===o.scope).flavors[ev.Card.Hover]:g[ev.Battle[o.scope]];
            candidates=entries.flatMap(x=>x.lines??[x]).filter(line=>line.text.ja===o.text);
        }
        const actual=candidates[o.slot];
        assert.deepEqual([actual?.bubble,actual?.cry],[o.bubble,o.cry],o.key);
    }
});

test('only the two intended JSON paths participate in normal editor transactions',async t=>{
    const root=mkdtempSync(join(tmpdir(),'stts-reaction-'));
    t.after(()=>rmSync(root,{recursive:true,force:true}));
    mkdirSync(join(root,'src/data'),{recursive:true});
    const drafts={};
    for(const file of reactionFiles){
        const base=readFileSync(file,'utf8');
        writeFileSync(join(root,file),base);
        drafts[file]={base,source:base+'\n'};
        assert.equal(await safeFile(root,file),realpathSync.native(join(root,file)));
    }
    await assert.rejects(safeFile(root,'src/data/backgroundFrames.json'),/src\/data/);
    const tx=new Transactions(root,join(root,'backups'));
    const result=await tx.apply(drafts,{build:false});
    assert.equal(result.ok,true,result.log);
    for(const f of reactionFiles)assert.equal(readFileSync(join(root,f),'utf8'),drafts[f].source);
});

test('editor compares only the editable and applied settings without sharing mutable fields',async()=>{
    const {outputFiles}=await build({plugins:[layoutConstants],stdin:{resolveDir:process.cwd(),contents:
        "export * from './tools/reaction-lab/rules.mjs';export * from './tools/reaction-lab/placement-settings.mjs';export * from './tools/reaction-lab/study.mjs'"},
        bundle:true,format:'esm',write:false,define:{'import.meta.url':JSON.stringify(import.meta.url)}});
    const {studioRules,gamePatch,studioPlacements,studioPlacementPatch,outputChanged,sequence}=await import(
        'data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
    const inventory=dedicated(),raw=read(rules),rows=dataset(inventory,{},true);
    assert.ok(rows.length>0&&rows.every(row=>!('review' in row)));
    const {plans,index,other}=studioRules({initial:raw,applied:raw},inventory);
    assert.deepEqual(plans.map(p=>p.name),['編集中','本体']);
    assert.deepEqual(gamePatch(plans[index],inventory),raw);
    plans[index].style[0].name='edited';
    assert.deepEqual(gamePatch(plans[other],inventory),read(rules));
    const steps=sequence(rows,plans,4,'追加なし',false,'',()=>.42,'敵行動',2,false,false);
    assert.ok(steps.length>1);
    assert.ok(steps.every(({cards})=>cards.length===2&&!outputChanged({a:cards[0],b:cards[1]})));
    assert.ok(outputChanged({a:{bubble:'cloud'},b:{bubble:'wing'}}));
    const applied=read(placement),initial=structuredClone(applied);
    initial.placement.scale=applied.placement.scale===60?45:60;
    const {settings,active}=studioPlacements({applied,initial});
    assert.equal(settings.length,2);
    assert.deepEqual(studioPlacementPatch(settings[active]),initial);
    settings[active].scale=31;
    assert.deepEqual(studioPlacementPatch(settings[1]),applied);
    assert.notEqual(initial.placement.scale,31);
});

test('both study pages build from the editor launch directory with drafts and leave the fallbacks intact',async t=>{
    const root=process.cwd();
    t.after(()=>process.chdir(root));
    const names=['reaction-rule-lab','reaction-playback'].map(s=>'docs/outputs/'+s+'.html');
    const before=names.map(f=>readFileSync(f,'utf8'));
    const draft=read(rules);
    draft.style[0].name='STUDIO_RULE_FROM_DRAFT';
    const sources={[rules]:JSON.stringify(draft),
        'src/data/reactions.ts':readFileSync('src/data/reactions.ts','utf8').replace(/thoughtLeadMs: *[0-9]+/,'thoughtLeadMs: 3817')};
    const fetchPart=async url=>{
        let body;
        await serveStudio(root,new URL(url,'http://localhost'),{writeHead(code){assert.equal(code,200)},end(s){body=s}});
        return body;
    };
    process.chdir(join(root,'tools/data-editor'));
    for(const file of reactionFiles){
        const {url}=await studioPage(file,sources);
        const html=await fetchPart(url);
        assert.match(html,/src="\.\/study.js"/);
        assert.doesNotMatch(html,/href="reaction-|ブラウザに自動保存|自動配置 [ⅠⅡ]|旧案|レガシー|初期案|前回の輪郭|比較案|案を複製|3列|全案|本体用JSON|<!-- standalone -->/);
        assert.match(html,file===rules?/本体のルールに戻す/:/本体の配置に戻す/);
        assert.doesNotMatch(html,/id="(clone|plan|patch|upload|copy|exportPlacement|tabs|reference)"/);
        const script=await fetchPart(url.replace('index.html','study.js'));
        assert.match(script,/reactionStudio/);
        assert.doesNotMatch(script,/自動配置 [ⅠⅡ]|全案をJSON|レガシー|localStorage\.setItem/);
        assert.match(script,/thoughtLeadMs:3817/);
        if(file===placement){
            assert.match(script,/STUDIO_RULE_FROM_DRAFT/);
            for(const key of ['joinControls','quality','times'])assert.ok(html.includes('id="'+key+'"'));
        }
    }
    for(const [index,f] of names.entries())assert.ok(before[index]===readFileSync(join(root,f),'utf8'));
});
