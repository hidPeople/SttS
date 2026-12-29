import test from 'node:test';
import assert from 'node:assert/strict';
import {relatedIndex} from '../related-pages.mjs';
import {programFor,dataFiles,analyze} from '../schema.mjs';
import {illustrationLinks,indexRelations} from '../public/related.js';
import {pageHistory} from '../public/editor-navigation.js';
import path from 'node:path';

test('real sprite consumers, card preview sounds, aliases, field references and draft changes',()=>{
    const root=process.cwd(),program=programFor(root),build=relatedIndex(root,dataFiles(root));
    const graph=build(program,{});
    assert.equal(build(program,{}),graph);
    const links=indexRelations(graph);
    const [out,into]=links({declaration:'EFFECT_SPRITES',entry:'mucus'});
    assert.ok(into.some(([,d,k])=>d==='ENEMY_DEFINITIONS'&&k==='slime'));
    assert.ok(into.some(([,d,k])=>d==='DAMAGE_SPRITE_EFFECTS'&&k==='mucus'));
    assert.equal(into.some(([,d])=>d==='TIP_CATALOG'),false);
    assert.ok(links({declaration:'ENEMY_DEFINITIONS',entry:'grunt'})[0].some(([,d])=>d==='EFFECT_SPRITES'));
    const sounds=links({declaration:'CARD_TACTICS_UI',entry:null})[0].filter(([,d])=>d==='SE_FILES').map(x=>x[2]);
    for(const key of ['use','draw','discard'])assert.ok(sounds.includes(key));
    assert.deepEqual(links({declaration:'CARD_TACTICS_UI',entry:'returnFromDiscard'})[0].filter(([,d])=>d==='SE_FILES').map(x=>x[2]),['draw']);
    assert.deepEqual(links({declaration:'SE_FILES',entry:'draw'})[1].filter(([,d])=>d==='CARD_TACTICS_UI'),[['src/data/cardTacticsUi.ts','CARD_TACTICS_UI',null]]);
    const file='src/data/enemies.ts',source=program.getSourceFile(path.join(root,file)).text;
    const edited=indexRelations(build(program,{[file]:{source:source.replaceAll("attackAttribute: 'mucus'","attackAttribute: 'strike'")}}));
    assert.equal(edited({declaration:'EFFECT_SPRITES',entry:'mucus'})[1].some(([,d,k])=>d==='ENEMY_DEFINITIONS'&&k==='slime'),false);
    assert.deepEqual(build(program,{}),graph);
    const menu=new Map();
    for(const [file,d,k] of graph.pages){
        if(!menu.has(file))menu.set(file,analyze(program,root,file,true).declarations);
        const node=menu.get(file).find(x=>x.name===d)?.node;
        assert.ok(node,file+' '+d);
        assert.ok(k===null||node.items?.[+k]||node.entries?.some(e=>e.key===k),file+' '+d+' '+k);
    }
});
test('Back and Forward reuse routes, skip duplicates, truncate a branch and handle cancelled navigation',async()=>{
    let canLeave=true;
    const state=[],visited=[],steps=[],errors=[];
    const nav=pageHistory({pushState:s=>state.push(s),replaceState:s=>state.push(s),go:n=>steps.push(n)},{
        confirm(){if(!canLeave)throw Error('stay');},
        open:async(page,scroll)=>{visited.push({page,scroll});nav.remember(page);},
        update(){},failed:e=>errors.push(e.message)
    });
    const first={special:'portrait',position:{selected:['A']}},second={file:'test',entry:'item'};
    nav.remember(first);nav.scroll('window',5,100);nav.remember(second);nav.remember({...second});
    assert.equal(state.length,2);
    await nav.pop(state[0]);assert.deepEqual(visited[0],{page:first,scroll:{window:[5,100]}});
    await nav.pop(state[1]);assert.deepEqual(visited[1].page,second);
    canLeave=false;await nav.pop(state[0]);assert.deepEqual(steps,[1]);assert.deepEqual(errors,['stay']);
    await nav.pop(state[1]);assert.equal(visited.length,2);
    canLeave=true;await nav.pop(state[0]);nav.remember({special:'voice'});
    assert.equal(state.at(-1).index,1);
    await nav.pop(null);assert.equal(visited.length,3);
});

test('card, artwork, prompts and frames navigate to the matching item, slot or exact still',()=>{
    const cards=['shrewd','pullout','shared'].map(key=>({key,label:key==='shrewd'?'したたか':key}));
    const rows=['shrewd_normal','pullout_normal','pulloutV_normal','pulloutV_prologue'].map((key,i)=>({
        key,section:'カード',id:i?'pullout':'shrewd',file:'card/'+key+'.png'
    }));
    const stills=['one','two'].map(key=>({key,section:'通常イベントスチル',id:'event',file:'event/'+key+'.png'}));
    const refs={cards,cardArtwork:cards.map(({key})=>({key,shared:key==='shared'?'pullout':undefined}))};
    const links=page=>illustrationLinks(page,[...rows,...stills],{refs,imageFiles:[stills[1].file]});
    for(const declaration of ['CARD_DEFINITIONS','CARD_ARTWORK']){
        const direct=links({declaration,entry:'shrewd'});
        assert.equal(direct[0][1],declaration==='CARD_ARTWORK'?'CARD_DEFINITIONS':'CARD_ARTWORK');
        assert.equal(direct[0][2],'shrewd');
        assert.match(direct[1][1],/したたか/);
        assert.equal(direct[1][2],rows[0].key);
    }
    assert.deepEqual(links({special:'prompts',prompt:rows[3]}).map(r=>r.slice(1)),[
        ['CARD_DEFINITIONS','pullout'],['CARD_ARTWORK','pullout','prologueV']
    ]);
    assert.equal(links({declaration:'CARD_ARTWORK',entry:'shared',position:'prologueV'})[1][2],rows[3].key);
    assert.equal(links({special:'prompts',prompt:stills[0]}).some(([f])=>f==='background'),false);
    const frame=links({special:'prompts',prompt:stills[1]})[0];
    assert.equal(frame[0],'background');
    assert.deepEqual(JSON.parse(frame[2]),['',stills[1].file]);
    assert.deepEqual(links({special:'background',image:stills[1].file}).map(r=>r[2]),['two']);
});
