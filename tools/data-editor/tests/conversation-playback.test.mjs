import * as timeline from '../public/timeline.js';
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
async function harness(type,mode='crop',extras={}) {
    const sounds=[], fog=[],draws=[], controls=new Map();
    const ctx={scale(){},beginPath(){},arc(){},moveTo(){},closePath(){},clip(){},translate(x,y){fog.push({x,y});},rotate(){},fillRect(){},save(){},restore(){},drawImage(img,x,y){draws.push({src:decodeURIComponent(img.src),x,y});}};
    const field=()=>({style:{},append(){},replaceChildren(){},getContext:()=>ctx});
    const get=key=>{if(!controls.has(key))controls.set(key,field());return controls.get(key);};
    let tick;
    const {createPreview}=load('tools/data-editor/public/conversation-preview.js',{
        '/shared/conversationTransition.js':logic,'../../../src/models/backgroundFrame.mjs':frames,
        './conversation-fields.js':fields,'./timeline.js':timeline,
        './sound-library.js':{conversationSounds:async(_,h,rewind)=>({
            clock:rewind?[{ms:1881},{ms:4859,durationMs:2250}]:[],files:['sigil-smooth-160'],
            hearts:h&&h.sound!==false?[{file:'sigil-smooth-160',ms:930,buffer:{}}]:[]
        }),soundClips:async ids=>ids.map(id=>({id,ms:2200})),playClips:(clips,...args)=>{sounds.push([clips.length,...args]);return ()=>sounds.push('stop');}},
    },{
        document:{createElement:field},Image:class {naturalWidth=1584;naturalHeight=944;async decode(){}},
        requestAnimationFrame:fn=>{tick=fn;return 1;},cancelAnimationFrame:()=>tick=undefined,performance:{now:()=>0}
    });
    const before={background:'old.png'};
    const page={background:'new.png',backgroundTransition:{type,duration:800,shakeStartMs:352,shakeDurationMs:500}};
    Object.assign(before,extras.before);Object.assign(page,extras.page);
    const settings={images:{'old.png':{mode,position:50},'new.png':{mode,position:50}},overrides:{}};
    const preview=createPreview({querySelector:get},{speed:'1',loop:false,text:false},style,'demo',
        {voices:extras.voices,config:Promise.resolve({framing:settings}),battle:async()=>({file:'background/Prison_cell.png',key:'prologue'}),sounds:async()=>({})},before,page,500);
    await new Promise(resolve=>setImmediate(resolve));
    const time=get('[data-time]');
    return {get,preview,time,page,draws,fog,sounds,tick:ms=>tick(ms),active:()=>!!tick,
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

test('battle dim, staggered smoke and simultaneous sounds share a clock and honor the sound cap',async()=>{
    const h=await harness('cut','stretch',{before:{background:''},page:{background:'',backgroundDim:.6,smog:true,
        smogSettings:{anchorX:500,anchorY:400,delayMs:50,intervalMs:250},se:['tvNoise','walk'],seDurationMs:1400}});
    assert.equal(h.time.max,1400);
    h.fog.length=0;
    assert.match(h.seek(50).src,/Prison_cell/);
    h.seek(255);
    assert.deepEqual(h.fog,[{x:500-8*2/3,y:400-92*2/3}]);
    h.fog.length=0;h.seek(554);assert.equal(h.fog.length,3);
    h.get('[data-play]').onclick();
    assert.deepEqual(h.sounds.at(-1),[2,0,1,1400]);
    h.tick(200);
    h.get('[data-pause]').onclick();
    assert.equal(h.sounds.at(-1),'stop');
    h.seek(400);h.get('[data-pause]').onclick();
    assert.deepEqual(h.sounds.at(-1),[2,400,1,1400]);
    h.preview.dispose();assert.equal(h.sounds.at(-1),'stop');
});
test('a page without smoke can explicitly time the reverse exit',async()=>{
    const h=await harness('cut','stretch',{before:{background:'',smog:true},page:{background:'',
        smogSettings:{exitDelayMs:20,exitIntervalMs:170,exitFadeMs:90}}});
    assert.equal(h.time.max,450);
    h.fog.length=0;h.seek(110);assert.equal(h.fog.length,2);
    h.fog.length=0;h.seek(450);assert.equal(h.fog.length,0);
    h.preview.dispose();
});

test('preview keeps page, rewind and repeated heartbeat sounds independent on their common timeline',async()=>{
    for(const sound of [true,false]){
        const h=await harness('rewind','crop',{page:{
            backgroundTransition:{type:'rewind',delayMs:500,duration:975,rewindSound:sound},
            heartbeat:{sound,delayMs:250,cycleMs:600,count:2,vignette:'none'},
            se:['walk'],seDurationMs:120
        }});
        assert.equal(h.time.max,sound?1625:1475);
        h.get('[data-play]').onclick();
        assert.deepEqual(h.sounds,sound?[[2,-1000,2],[1,0,1,120]]:[[1,0,1,120]]);
        h.tick(249);h.tick(260);h.tick(300);h.tick(850);h.tick(1500);
        const beats=h.sounds.filter(c=>c.length===3&&c[0]===1);
        assert.deepEqual(beats,sound?[[1,10,1],[1,0,1]]:[]);
        h.preview.dispose();
    }
});

test('voice preview follows speed, mute, pause, seek and next-page handoff',async()=>{
    const calls=[];
    const voices={
        stop:()=>calls.push('stop'),silence(){},
        timeline:async()=>({base:'test.mp3',cues:[{index:0,at:3000,duration:2000}],
            sync:(ms,speed)=>calls.push([ms,speed]),carry:ms=>calls.push({ms})})
    };
    const h=await harness('cut','crop',{voices});
    assert.equal(h.time.max,6200);
    h.get('[data-play]').onclick();h.tick(500);
    assert.deepEqual(calls.at(-1),[500,1]);
    const mute=h.get('[data-voice]');mute.checked=false;mute.onchange();
    h.tick(600);assert.equal(calls.at(-1),'stop');
    mute.checked=true;mute.onchange();assert.deepEqual(calls.at(-1),[600,1]);
    h.preview.pause();assert.equal(h.active(),false);
    h.seek(3200);h.get('[data-speed]').value='0.5';h.get('[data-pause]').onclick();
    h.tick(100);assert.deepEqual(calls.at(-1),[3250,.5]);
    h.preview.dispose(true);assert.deepEqual(calls.at(-1),{ms:3250});
});
test('diagonal movement uses the source margin for vertical movement without adding vertical borders',async()=>{
    const h=await harness('cut','crop',{page:{pageMotion:{pattern:'thrust',target:'background',strength:2}}});
    const points=Array.from({length:16},(_,i)=>h.seek(20+i*45));
    assert.ok(points.some(p=>p.y!==26.5));
    assert.ok(points.every(p=>p.y>=0&&p.y<=53));
});

test('a delayed effect receives its full per-clip cap, also after seeking',async()=>{
    const h=await harness('cut','crop',{page:{se:['walk',{sound:'cellStep',delayMs:970}],seDurationMs:300}});
    assert.equal(h.time.max,1270);
    h.seek(980);h.get('[data-pause]').onclick();
    assert.deepEqual(h.sounds.at(-1),[2,980,1,300]);
    h.preview.dispose();
});
