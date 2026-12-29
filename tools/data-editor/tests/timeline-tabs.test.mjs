import test from 'node:test';
import assert from 'node:assert/strict';
import {snappedStart,timePatch,dragTime,voiceStartTargets} from '../public/timeline.js';
import {orderedTabs,moveTab} from '../public/tab-layout.js';

test('timeline aligns either boundary in display pixels without negative starts',()=>{
    const points=[{at:120},{at:250},{at:410}];
    assert.equal(snappedStart(117,[0,80],points,5).start,120);
    assert.equal(snappedStart(174,[0,80],points,5).start,170);
    assert.equal(snappedStart(175,[0,80],points,-1).start,175);
    assert.equal(snappedStart(-10,[0,125],points,8).start,0);
    assert.equal(snappedStart(411,[0],points,8,0,400).start,400);
});
test('drag edits only once on release, capture loss cancels and Alt bypasses snapping',()=>{
    const handle={setPointerCapture(){}},lane={getBoundingClientRect:()=>({width:500})};
    const event=(x,altKey=false)=>({button:0,clientX:x,pointerId:1,preventDefault(){},altKey});
    const changes=[],shown=[];
    dragTime(handle,lane,()=>({origin:100,scale:2000,targets:[{at:300}],offsets:[0],
        save:n=>changes.push(n),preview:n=>shown.push(n),reset:()=>{}}));
    handle.onpointerdown(event(100));handle.onpointermove(event(148));
    assert.deepEqual(shown,[300]);assert.deepEqual(changes,[]);
    handle.onlostpointercapture();handle.onpointerup(event(148));assert.deepEqual(changes,[]);
    handle.onpointerdown(event(100));handle.onpointermove(event(148,true));handle.onpointerup(event(148));
    assert.deepEqual(changes,[292]);
});
test('cue changes preserve sibling settings and use the legacy string for immediate SE',()=>{
    const page={se:['walk','walk'],voiceClips:[{kind:'base',count:2,file:'a.mp3',delayMs:20}]};
    const moved=timePatch(page,'se.1',480);
    assert.deepEqual(moved.se,['walk',{sound:'walk',delayMs:480}]);
    assert.deepEqual(timePatch(moved,'se.1',0).se,page.se);
    assert.deepEqual(timePatch(page,'voiceClips.0',12).voiceClips,[{kind:'base',count:2,file:'a.mp3',delayMs:12}]);
    assert.equal(page.voiceClips[0].delayMs,20);
    assert.deepEqual(timePatch(page,'backgroundTransition',123,'crossfade'),{backgroundTransition:{type:'crossfade',delayMs:123}});
    assert.deepEqual(timePatch(page,'smogSettings.exitDelayMs',34),{smogSettings:{exitDelayMs:34}});
    assert.deepEqual(timePatch({backgroundTransition:{}},'backgroundTransition.shakeStartMs',60),{backgroundTransition:{shakeStartMs:60}});
});
test('tab preferences support special tabs, unknown IDs, incomplete order and new data files',()=>{
    const files=['cards','cardAppearance','ui','bgm','added'].map(id=>({file:'src/data/'+id+'.ts'}));
    const prefs={favorites:['missing','voice','ui'],order:['prompts','ui','missing']};
    const tabs=orderedTabs(files,prefs),ids=p=>orderedTabs(files,p).map(t=>t.id);
    assert.deepEqual(ids(prefs),['ui','voice','prompts','cards','cardAppearance','bgm','added']);
    const moved=moveTab(prefs,tabs,'voice','ui',false);
    assert.deepEqual(ids(moved),['voice','ui','prompts','cards','cardAppearance','bgm','added']);
    assert.ok(moved.order.includes('missing'));assert.ok(!moved.order.includes('added'));
    assert.equal(moveTab(prefs,tabs,'ui','cards',true),prefs);
    assert.deepEqual(ids(moveTab(prefs,tabs,'cards','bgm',true)),['ui','voice','prompts','cardAppearance','bgm','cards','added']);
});

test('wave starts cannot cross the core or use deleted, duplicate or out-of-range boundaries',()=>{
    const segments=[0,50,100,140,180,200,240].map(start=>({start}));
    const range={start:50,end:200,climax:{start:140,end:180}};
    assert.deepEqual(voiceStartTargets(segments,range,[range,{start:100,end:200}],50),[{at:50},{at:140}]);
});
