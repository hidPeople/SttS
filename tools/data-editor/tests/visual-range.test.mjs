import test from 'node:test';
import assert from 'node:assert/strict';
import {visualBounds, visualField, bindVisualRange, syncVisualRange} from '../public/visual-range.js';
import {scalarVariant} from '../public/field-policy.js';

test('mixed unions retain all literals of the active scalar kind',()=>{
    const variants=[{kind:'array'},...['a','b','c',true,false].map(x=>({kind:'enum',id:String(x),values:[x]}))];
    assert.deepEqual(scalarVariant(variants,{kind:'string',value:'b'}),{kind:'enum',id:'b',values:['a','b','c']});
    assert.deepEqual(scalarVariant(variants,{kind:'boolean',value:false}).values,[true,false]);
    assert.equal(scalarVariant(variants,{kind:'number',value:1}),undefined);
});

test('visual fields cover effects and normalized coordinates without gameplay or audio weights',()=>{
    for(const [group,key] of [['REACTION_UI','fontSize'],['SMOG_DEFAULTS','delayMs'],['PORTRAIT_OVERLAY_RULES','heightRatio'],['TUTORIAL_TIPS','x']])
        assert.ok(visualField(group,key));
    for(const [group,key] of [['ENEMY_DEFINITIONS','maxHp'],['SE_MIX','gain'],['TUTORIAL_TIPS','turn']])
        assert.ok(!visualField(group,key));
    assert.deepEqual(visualBounds('x',.5,{group:'DEFAULT_PORTRAIT_EP_POINTS'}),{min:0,max:1,step:.001});
    assert.deepEqual(visualBounds('opacity',.5,{group:'PORTRAIT_OVERLAY_STYLE'}),{min:0,max:1,step:.01});
    assert.ok(visualBounds('offsetX',0).min<0);
    assert.ok(visualBounds('frameRate',10).min>0);
    assert.deepEqual(visualBounds('radius',2,{min:.1,max:10,step:.1}),{min:.1,max:10,step:.1});
});

// Event contract only. No DOM rendering, browser or actual draft access.
test('range previews while dragging, commits once, follows manual and automatic values and dynamic limits',()=>{
    class Field extends EventTarget {
        min='';max='';value='';step='1';
        get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
        setAttribute(){}
    }
    const input=new Field(),host={append(){},ownerDocument:{createElement:()=>new Field()}},preview=[],saves=[];
    input.addEventListener('input',()=>preview.push(input.valueAsNumber));
    input.addEventListener('change',()=>saves.push(input.valueAsNumber));
    const range=bindVisualRange(input,host,'edgeFade',{title:'ぼかし',automatic:()=>8});
    assert.equal(input.value,'');
    assert.equal(+range.value,8);
    for(const v of [10,17,21]){range.value=String(v);range.oninput();}
    assert.deepEqual(preview,[10,17,21]);
    assert.deepEqual(saves,[]);
    range.onchange();
    assert.deepEqual(saves,[21]);
    input.value='150';
    input.dispatchEvent(new Event('input'));
    assert.equal(+range.value,150);
    assert.ok(+range.max>=150);
    range.value='120';range.oninput();
    assert.ok(+range.max>=150);
    input.value='';
    syncVisualRange(input);
    assert.equal(+range.value,8);
    const point=new Field();
    point.value='0';point.min='-5';point.max='6';
    const thumb=bindVisualRange(point,host,'x',{title:'位置',dynamic:true});
    point.min='-3';point.max='8';point.value='7';
    syncVisualRange(point);
    assert.deepEqual([+thumb.min,+thumb.max,+thumb.value],[-3,8,7]);
});
