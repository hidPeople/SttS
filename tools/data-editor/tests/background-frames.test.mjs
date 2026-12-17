import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { frameCatalog, saveFrame } from '../background-frames.mjs';
import { frameSetting, sourceRect, drawBackground } from '../../../src/models/backgroundFrame.mjs';

test('stretch keeps the entire source, crop distributes only the excess on the longer axis', () => {
    const crop = position => ({mode:'crop',position});
    assert.deepEqual(sourceRect(1584,944), {x:0,y:0,width:1584,height:944});
    assert.deepEqual(sourceRect(1584,944,crop(50)), {x:0,y:26.5,width:1584,height:891});
    assert.deepEqual(sourceRect(1600,960,crop(100)), {x:0,y:60,width:1600,height:900});
    assert.deepEqual(sourceRect(1920,1080,crop(0)), {x:0,y:0,width:1920,height:1080});
    for (const [w,h] of [[1536,857],[1536,864],[1584,944],[1600,960],[528,314],[640,360],[2000,720]]) {
        for (const p of [0,1,25,50,75,99,100]) {
            const r = sourceRect(w,h,crop(p));
            assert.ok(Math.abs(r.width/r.height-16/9)<1e-10);
            assert.equal(r.x,(w-r.width)*(p/100));
            assert.equal(r.y,(h-r.height)*(p/100));
            const image = {naturalWidth:w,naturalHeight:h};
            let args;
            drawBackground({drawImage:(...a)=>args=a},image,crop(p),0,0,256,144);
            assert.deepEqual(args,[image,r.x,r.y,r.width,r.height,0,0,256,144]);
        }
    }
});

test('image defaults, independent event and battle overrides, draft references, reset and stale writes', async t => {
    const root = await fs.mkdtemp(path.join(tmpdir(),'stts-frames-'));
    t.after(() => fs.rm(root,{recursive:true,force:true}));
    const file = 'background/cell.png';
    for (const [name,text] of Object.entries({
        'src/data/backgroundFrames.json':'{"images":{},"overrides":{}}',
        'src/data/conversations.ts':"const CONVERSATIONS={a:[{background:'background/cell.png'},{background:'background/cell.png'}],b:[]}; const CONVERSATION_EVENTS={b:{thumbnail:'event/end.png'}};",
        'src/data/battlePresentation.ts':"const BATTLE_BACKGROUNDS={stages:{1:'cell.png'}, events:{demo:'cell.png'}};",
        'assets/image/background/cell.png':'','assets/image/event/end.png':'','assets/image/background/title/title.png':'',
    })) {
        await fs.mkdir(path.dirname(path.join(root,name)),{recursive:true});
        await fs.writeFile(path.join(root,name),text);
    }
    let current = await frameCatalog(root);
    assert.deepEqual(current.groups[0].files,[file,'event/end.png']);
    assert.deepEqual(current.groups.find(g=>g.scope==='conversation:a').files,[file]);
    assert.deepEqual(current.groups.find(g=>g.scope==='conversation:b').files,['event/end.png']);
    const original = current.revision;
    const save = async (scope,setting) => current = await saveFrame(root,{}, {scope,file,setting,revision:current.revision});
    const crop = {mode:'crop',position:100};
    await save('',crop);
    await save('conversation:a',{mode:'stretch'});
    await save('battle:demo',{mode:'crop',position:0});
    current = await frameCatalog(root);
    assert.deepEqual(frameSetting(current.settings,file,'conversation:a'),{mode:'stretch'});
    assert.deepEqual(frameSetting(current.settings,file,'stage:1'),crop);
    assert.equal(frameSetting(current.settings,file,'battle:demo').position,0);
    await assert.rejects(saveFrame(root,{}, {scope:'',file,setting:null,revision:original}),/再取得/);
    await assert.rejects(save('conversation:b',crop),/画像/);
    await assert.rejects(save('',{mode:'crop',position:-1}),/整数/);
    await assert.rejects(save('',{mode:'crop',position:101}),/整数/);
    await save('conversation:a',null);
    assert.deepEqual(frameSetting(current.settings,file,'conversation:a'),crop);
    await save('',{mode:'stretch'});
    assert.equal(frameSetting(current.settings,file,'stage:1').mode,'stretch');
    assert.equal(frameSetting(current.settings,file,'battle:demo').position,0);
    const draft = await frameCatalog(root,{'src/data/conversations.ts':{source:"const CONVERSATIONS={d:[{background:'event/end.png'}]};"}});
    assert.ok(draft.groups.some(g=>g.scope==='conversation:d'));
});
