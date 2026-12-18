import test from 'node:test';
import assert from 'node:assert/strict';
import { findPages, pageIndex } from '../public/page-search.js';
import { tipPlacement } from '../public/text-studio.js';
import { programFor, analyze, dataFiles } from '../schema.mjs';

test('search ranks tab, heading, child, heading content and child content once each',()=>{
    const pages=pageIndex([{file:'src/data/example.ts',declarations:[
        {name:'other',node:{entries:[{key:'item',node:{source:'match in child'}}]}},
        {name:'second',node:{source:'match in heading'}},
        {name:'third',node:{entries:[{key:'matchKey',node:{source:'match'}}]}},
        {name:'matchGroup',node:{source:'match'}},
    ]}],{},['Match tab']);
    const hits=findPages(pages,' ＭＡＴＣＨ ');
    assert.deepEqual(hits.map(h=>h.kind),['タブ名','見出し名','小項目名','見出しの内容','小項目の内容']);
    assert.equal(hits[2].page.entry,'matchKey');
    assert.match(hits[4].excerpt,/match in child/);
    assert.deepEqual(findPages(pages,'   '),[]);
});
test('project search uses form destinations and localized titles with the current draft',()=>{
    const root=process.cwd(),original=programFor(root),file='src/data/ui.ts';
    const source=original.getSourceFile(root+'/'+file).text.replace('selfLabelFontSize: 14','selfLabelFontSize: 145678');
    const modified=programFor(root,{[file]:source},original);
    const models=dataFiles(root).map(f=>analyze(modified,root,f,true));
    const pages=pageIndex(models,{cards:[{key:'strike',label:'ストライク',english:'Strike'}]},[]);
    const find=q=>findPages(pages,q).map(x=>x.page);
    assert.ok(find('145678').some(p=>p.entry==='selfLabelFontSize'));
    assert.ok(find('行動予告の文字サイズ').some(p=>p.declaration==='ENEMY_INTENT_TEXT'));
    assert.ok(find('ストライク').some(p=>p.declaration==='CARD_ARTWORK'&&p.entry==='strike'));
    assert.ok(find('液跡').some(p=>p.entry==='epResidue'));
    assert.ok(find('チュートリアル')[0].tab==='チュートリアルTips');
    assert.ok(find('endFirstTurn').some(p=>p.entry==='0'&&p.rank===2));
    assert.ok(find('endFirstTurn').some(p=>p.label==='endFirstTurn'));
    assert.equal(analyze(modified,root,file).declarations.find(d=>d.name==='ENEMY_INTENT_TEXT').node.entries.find(e=>e.key==='selfLabelFontSize').node.value,145678);
});
test('tutorial placement keeps the panel on screen and respects alignment and offset',()=>{
    assert.deepEqual(tipPlacement({anchor:'screen',x:9000,y:-2},300,100),[972,8]);
    assert.deepEqual(tipPlacement({anchor:'card',x:5,y:-5},300,100),[615,413]);
    assert.deepEqual(tipPlacement({anchor:'enemyIntent',x:0,y:-12},300,100),[712,63]);
});
