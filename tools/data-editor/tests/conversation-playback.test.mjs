import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import * as frames from '../../../src/models/backgroundFrame.mjs';
import * as fields from '../public/conversation-fields.js';

// Exercise the real canvas renderer's source rectangles and clock without a browser.
function load(path, deps={},globals={}) {
    const exports={};
    const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{
        compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
    }).outputText;
    new Function('require','exports',...Object.keys(globals),js)(id=>deps[id],exports,...Object.values(globals));
    return exports;
}
const data=load('src/data/conversationTransitions.ts');
const logic=load('src/models/conversationTransition.ts',{'../data/conversationTransitions':data});
const style=data.CONVERSATION_TRANSITIONS;
async function harness(type,mode='crop') {
    const draws=[], controls=new Map();
    const ctx={fillRect(){},save(){},restore(){},drawImage(img,x,y){draws.push({src:decodeURIComponent(img.src),x,y});}};
    const field=()=>({style:{},append(){},replaceChildren(){},getContext:()=>ctx});
    const get=key=>{if(!controls.has(key))controls.set(key,field());return controls.get(key);};
    let tick;
    const {createPreview}=load('tools/data-editor/public/conversation-preview.js',{
        '/shared/conversationTransition.js':logic,'../../../src/models/backgroundFrame.mjs':frames,
        './conversation-fields.js':fields,
    },{
        document:{createElement:field},Image:class {naturalWidth=1584;naturalHeight=944;async decode(){}},
        requestAnimationFrame:fn=>{tick=fn;return 1;},cancelAnimationFrame:()=>tick=undefined,performance:{now:()=>0}
    });
    const before={background:'old.png'};
    const page={background:'new.png',backgroundTransition:{type,duration:800,shakeStartMs:352,shakeDurationMs:500}};
    const settings={images:{'old.png':{mode,position:50},'new.png':{mode,position:50}},overrides:{}};
    const preview=createPreview({querySelector:get},{speed:'1',loop:false,text:false},style,'demo',
        {config:Promise.resolve({framing:settings})},before,page,500);
    await new Promise(resolve=>setImmediate(resolve));
    const time=get('[data-time]');
    return {get,preview,time,page,draws,tick:ms=>tick(ms),active:()=>!!tick,
        seek(ms){time.value=ms;time.oninput();return draws.at(-1);}};
}
test('preview seeks the exact framing before, during and after the last flash, including edited timing',async()=>{
    const h=await harness('flash');
    assert.equal(h.time.max,852);
    assert.equal(h.seek(352).y,26.5);
    assert.equal(h.seek(512).y,26.5-12*891/720);
    assert.match(h.seek(559).src,/old.png/);
    assert.match(h.seek(560).src,/new.png/);
    assert.equal(h.seek(852).y,26.5);
    h.page.backgroundTransition.shakeDurationMs=1000;
    h.preview.update();
    assert.equal(h.time.max,1352);
    assert.equal(h.seek(672).y,26.5-12*891/720);
    h.preview.dispose();
});
test('repeat returns to the original page and disposal stops the clock',async()=>{
    const h=await harness('flash','stretch');
    assert.equal(h.time.max,800);
    const loop=h.get('[data-loop]');loop.checked=true;loop.onchange();
    h.tick(800);assert.match(h.draws.at(-1).src,/new.png/);
    h.tick(1200);assert.match(h.draws.at(-1).src,/old.png/);
    h.preview.dispose();assert.equal(h.active(),false);
});
test('shake-only playback, slow motion and pause are independent of the saved times',async()=>{
    const h=await harness('cut');
    h.get('[data-speed]').value='0.25';
    h.get('[data-play]').onclick();
    h.tick(2048);
    assert.equal(h.time.value,512);
    assert.match(h.draws.at(-1).src,/new.png/);
    h.get('[data-pause]').onclick();
    assert.equal(h.active(),false);
    h.preview.dispose();
});
