import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import {programFor} from '../schema.mjs';
import {reactionPreview} from '../reaction-preview.mjs';
import {previewTiming} from '../public/reaction-editor.js';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const program=programFor(root);
const run=(scenario={},initial=false)=>reactionPreview(program,root,{scenario,initial});

test('all cards resolve to editable candidates with multiple targets, restrictions and damage traces',()=>{
    const {catalog}=run({},true);
    for(const {id:card} of catalog.cards){
        for(const patch of [{},{enemy:{InsertM:1}},{player:{Hunger:1},levels:{M:3,V:3},relic:{livingClothes:1}},{energy:0}]){
            const result=run({card,target:'grunt',other:'slime',ep:6,...patch});
            assert.ok(result.options.length>0,card);
            for(const r of result.options){
                assert.ok(r.quote.ja&&r.group,card);
                if(r.group==='REACTION_TABLES')assert.ok(r.entry&&r.row>=0&&r.slot>=0);
            }
        }
    }
});

test('automatic targets, card-specific quotes and exact edit positions',()=>{
    const s={card:'hazyPiston',player:{Aftershocks:2},target:'slime',other:'grunt',second:{InsertV:1}};
    const r=run(s);
    assert.ok(r.redirected&&r.flags.includes('male'));
    assert.equal(r.options.length,3);
    const source=fs.readFileSync(new URL('../../../src/data/cards.ts',import.meta.url),'utf8');
    for(const q of r.options){
        assert.equal(q.group,'CARD_DEFINITIONS');
        assert.ok(source.slice(q.start,q.start+300).includes(q.quote.ja));
    }
    assert.equal(run({...s,player:{Aftershocks:1}}).options[0].entry,'blocked');
    const clothes={card:'defend',block:1,relic:{livingClothes:true}};
    assert.equal(run(clothes).options[0].group,'CARD_DEFINITIONS');
    assert.equal(run({...clothes,block:0}).options[0].group,'REACTION_TABLES');
    assert.equal(run({...clothes,enemy:{InsertM:1}}).options[0].speech,false);
});

test('condition priorities, peak prediction, Gagged filtering, and idle threshold',()=>{
    const first=s=>run(s).options[0];
    assert.equal(first({player:{Fainted:1},energy:0}).group,'SILENT_REACTION');
    assert.notEqual(first({energy:0}).row,first({energy:0,paidAftershocks:true}).row);
    assert.notEqual(first({player:{Bound:1}}).row,first({player:{DesperateToCum:1}}).row);
    const riding={card:'cowgirlRiding',target:'grunt',ep:6};
    assert.notEqual(first(riding).row,first({...riding,armed:true}).row);
    const idle={event:'idle',enemy:{IntrudedM:1}};
    assert.ok(run(idle).options.every(q=>!q.speech));
    const limit=run({},true).catalog.ui.idleIntensityBelow;
    assert.equal(run({...idle,intensity:limit}).options.length,0);
    assert.ok(run({...idle,intensity:limit-1}).options.length);
    assert.notEqual(first({event:'portrait',ep:7}).row,first({event:'portrait',ep:8}).row);
});

test('touch duration includes the entrance and freezes an unfinished pose during exit',()=>{
    const painter={duration:430,exitMs:205};
    const t=previewTiming(painter,3000);
    assert.equal(t.total,3205);
    assert.deepEqual(t.at(3001),{elapsed:430,exit:1});
    assert.deepEqual(previewTiming(painter,120).at(140),{elapsed:120,exit:20});
    assert.equal(previewTiming(painter).end,930);
});
