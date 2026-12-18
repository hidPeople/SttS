import test from 'node:test';
import assert from 'node:assert/strict';
import {relicGrid,settingsBounds} from '../../../src/models/relicLayout.mjs';
import {autoWait,recallPose,pulseBounds,actionStarts,holdProgress,promptBrightness,reorder,rewardShares,tintMs} from '../public/presentation-values.js';
import {bindPresentation,RIBBON_HUD,CARD_HOVER} from '../public/presentation-bindings.js';
import {editLiteral} from '../literal-edit.mjs';

test('preview reports the probability actually available to each rarity',()=>{
    const shares=values=>Object.values(rewardShares(values).shares).map(v=>Math.round(v*100));
    assert.deepEqual(shares({common:.6,uncommon:.3,rare:.1}),[60,30,10]);
    assert.deepEqual(shares({common:.6,uncommon:.15}),[85,15,0]);
    assert.deepEqual(shares({common:.6,uncommon:.7,rare:.1}),[60,40,0]);
    assert.deepEqual(shares({}),[100,0,0]);
});
test('short actions wait until the minimum interval, long ones do not wait',()=>{
    assert.deepEqual(actionStarts(1000,[300,1350,400]).map(s=>s.start),[0,1000,2350]);
    assert.deepEqual(actionStarts(0,[300,1350,400]).map(s=>s.start),[0,300,1650]);
    const order=[1,0,2];
    assert.deepEqual(reorder(order,0,2),[0,2,1]);
    assert.deepEqual(reorder(order,2,0),[2,1,0]);
    assert.deepEqual(order,[1,0,2]);
});
test('preview uses the full hold time, the flash cap and a complete brightness cycle',()=>{
    const c={progressStartMs:400,openMs:1000};
    assert.deepEqual([399,400,700,1000].map(t=>holdProgress(t,c)),[0,.4,.7,1]);
    assert.equal(tintMs({tintRatio:.45,maxTintDuration:72},300),72);
    assert.equal(tintMs({tintRatio:.45,maxTintDuration:72},80),36);
    const prompt={cycleDuration:1500,minBrightness:.75};
    assert.deepEqual([0,750,1500].map(t=>promptBrightness(t,prompt)),[1,191/255,1]);
});
test('draw helpers keep the same nested references when switching drafts',()=>{
    const flex=RIBBON_HUD.epFlex;
    bindPresentation('RIBBON_HUD',{epFlex:{frame:2},epRim:{},hpColors:['#ffffff']});
    bindPresentation('RIBBON_HUD',{epFlex:{frame:1},epRim:{},hpColors:['#aaaaff']});
    assert.equal(flex.frame,1);
    assert.equal(RIBBON_HUD.hpColors[0],'#aaaaff');
    bindPresentation('CARD_HOVER',{bottomY:695});
    assert.equal(CARD_HOVER.bottomY,695);
});
test('numeric colour changes preserve the literal type and neighbouring comments',()=>{
    const source='const c = { edge: 0xffffff, // border\n x: 3 };';
    const start=source.indexOf('0xffffff');
    assert.equal(editLiteral(source,{start,end:start+8,original:'0xffffff',replacement:'0x000011'}),source.replace('ffffff','000011'));
});

test('pulse handles cannot cross each other or overlap adjacent pulses',()=>{
    const list=[{start:.13,end:.35},{start:.59,end:.88}];
    assert.deepEqual(pulseBounds(list,0,'start'),[0,.34]);
    assert.deepEqual(pulseBounds(list,0,'end'),[.14,.59]);
    assert.deepEqual(pulseBounds(list,1,'start'),[.35,.87]);
    assert.deepEqual(pulseBounds(list,1,'end'),[.6,1]);
});

test('relic rows reserve an icon of space before settings even as the icon layout changes',()=>{
    const layout={x:386,iconSize:34};
    const grid=relicGrid(layout,2);
    assert.equal(grid.columns,21);
    assert.deepEqual(grid.offset(21),{x:0,y:36});
    assert.deepEqual(grid.offset(43),{x:36,y:72});
    for(const iconSize of [18,34,40,56])for(const gap of [0,2,10]){
        const {columns,offset}=relicGrid({...layout,iconSize},gap);
        const spare=settingsBounds.x-settingsBounds.width/2-layout.x-offset(columns-1).x-iconSize/2;
        assert.ok(spare>=iconSize&&spare<2*iconSize+gap);
    }
});
test('automatic reading time skips line breaks and card recall reaches the configured arc',()=>{
    assert.equal(autoWait('あA\r\n漢',{baseMs:3000,perCharacterMs:30,latinWeight:1,japaneseWeight:2}),3150);
    const start={x:1200,y:625,duration:400,angle:12,arc:85},end={x:640,y:605,angle:0};
    assert.deepEqual(recallPose(start,end,-100),{x:1200,y:625,scale:.8,angle:12});
    assert.deepEqual(recallPose(start,end,200),{x:920,y:530,scale:.9,angle:6});
    assert.deepEqual(recallPose(start,end,400),{...end,scale:1});
});
