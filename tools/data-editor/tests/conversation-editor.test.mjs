import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { analyze,programFor } from '../schema.mjs';
import { literal } from '../public/sprite-values.js';
import { child,editPages,readPage,timingFor,transitionFor,patchFields,lineText } from '../public/conversation-fields.js';
import { displayName,summary } from '../public/data-overview.js';
import { updateLiteralModel } from '../public/field-policy.js';
import { sourceLiteral } from '../public/source-format.js';

const root=process.cwd(), program=programFor(root);
const model=analyze(program,root,'src/data/conversations.ts');
const list=model.declarations.find(d=>d.name==='CONVERSATIONS').node;
const config=literal(analyze(program,root,'src/data/conversationTransitions.ts').declarations.find(d=>d.name==='CONVERSATION_TRANSITIONS').node);
const group=child(list,'defeatGrunt');
const page=group.items.find(n=>child(n,'backgroundTransition'));
function syntax(text){
    const parsed=ts.createSourceFile('test.ts','const pages = '+text,ts.ScriptTarget.Latest,true);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>d.messageText),[]);
    return parsed.statements[0].declarationList.declarations[0].initializer;
}

test('every current event can use the dedicated page editor and bilingual fields',()=>{
    for(const {node} of list.entries){
        for(const item of node.items){
            const page=readPage(item);
            assert.ok(page.text.ja && page.text.en && page.speaker);
        }
    }
    assert.equal(displayName('CONVERSATIONS','defeatGrunt',group,model),'敗北(下級兵)：もう逃げられない');
});
test('transition automatic, explicit, no background and first-page rules match playback',()=>{
    const page={background:'event/cg.png',backgroundTransition:{type:'flash',duration:800}};
    assert.equal(transitionFor(undefined,page).type,'cut');
    assert.equal(transitionFor({},page).type,'cut');
    const battlePage={background:'',backgroundTransition:{type:'faint',textDelayMs:1400}};
    assert.deepEqual(transitionFor({},battlePage,true),battlePage.backgroundTransition);
    assert.deepEqual(transitionFor(undefined,battlePage),{type:'cut',textDelayMs:1400});
    assert.equal(transitionFor({}, {background:''},true).type,'cut');
    assert.equal(transitionFor(page,page).type,'flash');
    assert.equal(transitionFor(page,{background:page.background}).type,'cut');
    assert.equal(transitionFor(page,{background:'event/new.png'}).type,'crossfade');
    for(const [duration,start,ms] of [[800,352,500],[1000,440,625],[1800,792,1125]])
        assert.deepEqual(timingFor('flash',config,{duration}),{shakeStartMs:start,shakeDurationMs:ms});
    assert.equal(timingFor('cut',config).shakeStartMs,0);
});
test('changing effects retains other values and does not rewrite localized text',()=>{
    const edit=patchFields(page,{backgroundTransition:{shakeDurationMs:720,shakeStartMs:undefined},smog:true});
    syntax(edit);assert.ok(edit.includes(child(page,'text').source));
    assert.match(edit,/shakeDurationMs: 720/);assert.match(edit,/duration: 800/);
    assert.doesNotMatch(edit,/shakeStartMs/);assert.match(edit,/smog: true/);
    const reset=patchFields(page,{backgroundTransition:undefined});
    syntax(reset);assert.doesNotMatch(reset,/backgroundTransition/);
    const fresh=patchFields(group.items[0],{backgroundTransition:{type:'cut', duration:undefined,originX:undefined}});
    syntax(fresh);assert.doesNotMatch(fresh,/undefined/);
});
test('copy, insert, reorder and delete preserve neighbor pages',()=>{
    for(const [action,len,next] of [['new',1,2],['copy',1,2],['up',0,0],['down',0,2],['delete',-1,1]]){
        const result=editPages(group,1,action,model.source);
        const source=syntax(result.source);
        assert.equal(result.next,next);assert.equal(source.elements.length,group.items.length+len);
        if(!['new','delete'].includes(action))assert.equal(source.elements[next].getText(),group.items[1].source);
    }
});
test('an earlier text edit shifts all later source positions before a structural change',()=>{
    const target=lineText(child(page,'text')).ja;
    const text="新しい本文'\n２行目";
    updateLiteralModel(model,target,sourceLiteral(text),text,'draft');
    const result=patchFields(page,{backgroundTransition:{type:'cut',duration:undefined}});
    syntax(result);
    assert.ok(result.includes(sourceLiteral(text)));
    assert.match(result,/type: 'cut'/);
    assert.doesNotMatch(result,/duration: 800/);
});

test('overview rows describe the configured results and expose their Japanese names',()=>{
    for(const [file,name] of [['cards','CARD_DEFINITIONS'],['relics','RELIC_DEFINITIONS'],['statuses','STATUS_DESCRIPTIONS'],['enemies','ENEMY_DEFINITIONS']]){
        const data=analyze(program,root,'src/data/'+file+'.ts');
        const rows=data.declarations.find(d=>d.name===name).node.entries.filter(e=>e.key);
        for(const {node,key} of rows){
            assert.equal(summary(name,node).length,3);
            assert.ok(displayName(name,key,node,data));
        }
        if(file==='cards')assert.deepEqual(summary(name,rows.find(e=>e.key==='strike').node),[1,'スターター',['攻撃']]);
    }
});

import {soundTable,editSound} from '../public/sound-library.js';
import {orderedDeclarations,entryTitle} from '../public/editor-outline.js';
import {movePriority,prioritySource} from '../public/priority-editor.js';
import {referenceSignature} from '../literal-edit.mjs';

test('new sound and mix can be saved together without losing other aliases or trigger rules',()=>{
    const file='src/data/soundEffects.ts', se=analyze(program,root,file);
    const sounds=soundTable(se);
    assert.equal(sounds.sigil.files.length,3);
    assert.deepEqual(sounds.orgasmSigil.files,sounds.sigil.files);
    assert.equal(typeof sounds.orgasmSigil.mix.gain,'number');
    const quieter=editSound(se,'orgasmSigil',sounds.orgasmSigil.files,.55);
    assert.equal(quieter,se.source.replace(/(orgasmSigil: \{[^}]*?gain: )[\d.]+/,(_,prefix)=>prefix+'0.55'));
    assert.match(quieter,/orgasmSigil: \{[^}]*gain: 0\.55/);
    assert.deepEqual(sounds.tvNoise.files,['se_tv_za-za-']);
    const source=editSound(se,'extraSample',['first','second'],.34);
    assert.notEqual(referenceSignature(source),referenceSignature(se.source));
    assert.ok(source.includes("extraSample: ['first', 'second']"));
    assert.match(source,/extraSample: { gain: 0.34 }/);
    assert.equal(ts.createSourceFile(file,source,ts.ScriptTarget.Latest).parseDiagnostics.length,0);
    assert.match(editSound(se,'hover',['hover-B-soft'],.7),/hover: { group: 'hover', gapMs: 100, repeatGain: 0.75, gain: 0.7 }/);
    assert.throws(()=>editSound(se,'../bad',[],1));
});
test('card artwork is the first editable section with names in both languages',()=>{
    const art=analyze(program,root,'src/data/cardAppearance.ts');
    assert.equal(orderedDeclarations(art.declarations)[0].name,'CARD_ARTWORK');
    assert.equal(entryTitle('CARD_ARTWORK','strike','strike',{cards:[{key:'strike',label:'ストライク',english:'Strike'}]}),'ストライク · Strike');
});
test('group and factor drops are independent, respect types and retain both status rows',()=>{
    const m=analyze(program,root,'src/data/portraitFactors.ts');
    const list=child(m.declarations[0].node,'priority');
    const groups=list.items.map(node=>({...literal(node),node}));
    assert.equal(movePriority(groups,{row:1,item:0},{row:2,item:1}),groups);
    const updated=movePriority(groups,{row:1,item:0},{row:3,item:0});
    const moved=movePriority(updated,{row:2},{row:0});
    assert.equal(moved[0].type,'connections');
    assert.equal(moved[3].factors[0],groups[1].factors[0]);
    assert.equal(moved[2].factors.length,groups[1].factors.length-1);
    const result=syntax(prioritySource(list,m.source,moved));
    assert.equal(result.elements.length,groups.length);
});

test('editing a transition or duplicating a page never reformats sibling pages or the bilingual call',()=>{
    for(const {node} of list.entries) {
        if(!node.items.length)continue;
        for(const item of node.items)assert.equal(patchFields(item,{}),item.source);
        const first=node.items[0],copy=editPages(node,0,'copy',model.source);
        const after=syntax(copy.source);
        assert.equal(after.elements[1].getText(),first.source);
        node.items.forEach((item,i)=>assert.equal(after.elements[i+1].getText(),item.source));
    }
    const t=child(page,'backgroundTransition');
    const type=child(t,'type');
    const edited=patchFields(page,{backgroundTransition:{type:'wake'}});
    assert.equal(edited,page.source.slice(0,type.start-page.start)+"'wake'"+page.source.slice(type.end-page.start));
});
