import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {analyze,dataFiles,programFor} from '../schema.mjs';
import {literal} from '../public/sprite-values.js';
import {inspectionTitles,sceneGroups,definition,soundValue,soundRows,soundPair,sensitivity,bindings,summarizeDeck} from '../public/inspection-values.js';

const root=process.cwd(),program=programFor(root);
const modelFor=file=>analyze(program,root,'src/data/'+file+'.ts');

test('inspection pages point to actual data declarations and have unique destinations',()=>{
    const names=dataFiles(root).flatMap(f=>analyze(program,root,f,true).declarations.map(d=>d.name));
    for(const id of Object.keys(inspectionTitles))assert.equal(names.filter(k=>k===id).length,1,id);
    for(const group of sceneGroups)assert.ok(inspectionTitles[group]);
});

test('game formula accepts draft weights and the unmodified source selects the prologue pair',()=>{
    const base=modelFor('baseVoice'),voices=modelFor('voices');
    const data=Object.fromEntries(base.declarations.map(d=>[d.name,literal(d.node)]));
    const gagged=new Set(literal(definition(voices,'VOICE_RESTRICTIONS')).Gagged);
    const js=ts.transpileModule(readFileSync('src/models/baseVoiceFormula.ts','utf8'),{compilerOptions:{
        target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext
    }}).outputText;
    return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64')).then(({baseVoiceFormula})=>{
        const state={desire:0,after:0,ep:0,floor:0,hungry:true,gagged:false,oral:false,intrude:0,parasites:0,chain:0,turnedOn:false};
        const select=insert=>baseVoiceFormula(data,gagged).chooseBaseVoice({...state,insert}).files;
        assert.match(select(0)[0],/^15_/);
        assert.match(select(1)[0],/^17_/);
        const w=data.weights.starvation;
        w.base[0]=w.base[1];w.bpm[0]=w.bpm[1];
        assert.deepEqual(select(0),select(1));
    });
});

test('preview resolves layered cues, choices, delays and repeated sound suppression',()=>{
    const model=modelFor('soundEffects');
    const rows=name=>soundRows(soundValue(definition(model,name),model));
    assert.deepEqual(rows('TURN_REWIND_SE')[0][1],[{sound:'timeAbility'},{sound:'rewindClock',durationMs:2250}]);
    assert.equal(rows('parasite').length,3);
    assert.equal(rows('intrusion')[0][1][1].delayMs,90);
    assert.ok(rows('intentSounds').flatMap(r=>r[1]).every(l=>typeof l.sound==='string'));
    assert.ok(rows('intentSounds').length>20);
    const mix={gapMs:80,repeatGain:.6};
    assert.equal(soundPair('test',mix,79).length,1);
    assert.equal(soundPair('test',mix,80)[1].gain,.6);
    assert.equal(soundPair('test',mix,245)[1].gain,1);
});

test('results distinguish common thresholds, duplicate bindings and duplicate cards',()=>{
    const levels={1:{requiredEpDamage:10,requiredOrgasmCount:2,conditionMode:'or'},2:{requiredEpDamage:20,requiredOrgasmCount:3,conditionMode:'and'}};
    assert.equal(sensitivity(levels,24,0,0),1);
    assert.equal(sensitivity(levels,24,3,1),3);
    assert.deepEqual(summarizeDeck(['a','b','b']),[['b',2],['a',1]]);
    assert.deepEqual(bindings({hide:{buttons:[2]},log:{buttons:[2]}}),[['右クリック','非表示 / バックログ','重複']]);
});
