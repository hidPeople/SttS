import test from 'node:test';
import assert from 'node:assert/strict';
import {pulseBounds,actionStarts,holdProgress,promptBrightness,reorder,rewardShares,tintMs} from '../public/presentation-values.js';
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
