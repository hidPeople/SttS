import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { programFor } from '../schema.mjs';
import { portraitPreviewConfig, implementationPortraitPlacement } from '../portrait-preview-config.mjs';
import { portraitGameRect, handPreviewRects, drawPortraitGame, previewGamePoint, draggedPlacement } from '../public/portrait-preview.js';
import { paintSmoke, smokeOffset, smokeHeight, smokeSweep, tintSmoke } from '../../../src/models/handBackground.mjs';
const root=process.cwd();
const config=portraitPreviewConfig(programFor(root),root);

test('zero solid height preserves the source alpha and zero speed holds the current offset',()=>{
    const image={width:1825,height:299},calls=[];
    const ctx={canvas:image,save(){},restore(){},clearRect(){},drawImage(){calls.push('mask');},
        fillRect(){calls.push([this.globalCompositeOperation,this.fillStyle]);}};
    const height=smokeHeight(180,0);
    assert.equal(height,180);
    assert.equal(smokeHeight(210,72),210);
    assert.equal(smokeHeight(60,72),72);
    paintSmoke(ctx,image,'#173d78',height,0);
    assert.deepEqual(calls,['mask',['source-in','#173d78']]);
    assert.equal(smokeOffset(30,0,5000,1280),30);
    assert.equal(smokeOffset(2,-9,1000,1280),1273);
    assert.equal(smokeOffset(1279,17,1000,1280),16);
});

test('drag coordinates account for canvas CSS scale, letterboxing and player scale',()=>{
    const c={width:1280,height:720,player:{scale:2}};
    const canvas={width:960,height:600},bounds={left:100,top:50,width:480,height:300};
    const from=previewGamePoint(340,200,bounds,canvas,c);
    assert.deepEqual(from,{x:640,y:360});
    const to=previewGamePoint(355,215,bounds,canvas,c);
    assert.deepEqual(draggedPlacement({offsetX:10,offsetY:-10},from,to,c),{offsetX:30,offsetY:10});
});

test('implementation reset resolves aliases/defaults without executing or compiling game code',()=>{
    const source=`const DEFAULT_CHARACTER_PLACEMENT = {displayHeight:700,offsetX:0,offsetY:0};
    const CHARACTER_PORTRAITS = { A: {displayHeight:560,offsetY:-10}, B:'A', C:'B', loop:'loop' };`;
    assert.deepEqual(implementationPortraitPlacement(source,'C'),{displayHeight:560,offsetX:0,offsetY:-10});
    assert.deepEqual(implementationPortraitPlacement(source,'new'),{displayHeight:700,offsetX:0,offsetY:0});
    assert.throws(()=>implementationPortraitPlacement(source,'loop'),/循環/);
});

test('game coordinates come from source, including draft scale and status row changes',()=>{
    assert.deepEqual([config.width,config.height],[1280,720]);
    assert.deepEqual(config.log,{x:300,y:150,width:280,height:348});
    assert.equal(config.player.y,config.statuses.y+config.statuses.iconSize/2);
    const player=fs.readFileSync('src/data/player.ts','utf8').replace(/battleScale:\s*[\d.]+/,'battleScale: 1.75');
    const ui=fs.readFileSync('src/data/ui.ts','utf8').replace('x: 30, y: 118, iconSize: 32','x: 30, y: 180, iconSize: 40');
    const draftUI=ui.replace(/backSpeed:\s*-?[\d.]+/, 'backSpeed: -12.5')
      .replace(/frontHeight:\s*\d+/,'frontHeight: 235').replace(/backHeight:\s*\d+/,'backHeight: 150');
    const draft=portraitPreviewConfig(programFor(root,{'src/data/player.ts':player,'src/data/ui.ts':draftUI}),root);
    assert.deepEqual([draft.overlay.backHeight,draft.overlay.frontHeight],[150,235]);
    assert.equal(draft.overlay.backSpeed,-12.5);
    assert.equal(draft.player.scale,1.75);assert.equal(draft.player.y,200);
});
test('portrait geometry scales size and offsets about the top centre; faint displacement stays in screen coordinates',()=>{
    const c={...config,player:{x:145,y:134,scale:2,faintOffset:38}};
    const image={naturalWidth:1000,naturalHeight:2000};
    assert.deepEqual(portraitGameRect(image,{displayHeight:700,offsetX:10,offsetY:-5},c),{x:-185,y:124,width:700,height:1400});
    assert.equal(portraitGameRect(image,{displayHeight:700,offsetY:-5},c,true).y,162);
    assert.deepEqual(portraitGameRect(image,{displayHeight:400},config),{x:config.player.x-100*config.player.scale,y:config.player.y,width:200*config.player.scale,height:400*config.player.scale});
});
test('hand layout matches the game spread and curvature for zero, one and ten cards',()=>{
    assert.deepEqual(handPreviewRects(config,0),[]);
    const one=handPreviewRects(config,1)[0];assert.equal(one.x,config.hand.centerX);assert.equal(one.y,config.hand.y);assert.equal(one.angle,0);
    const many=handPreviewRects(config,10);assert.equal(many[0].x,config.hand.minX);assert.equal(many.at(-1).x,config.hand.maxX);
    assert.equal(many[0].y,config.hand.y+config.hand.bendY);assert.equal(many[0].angle,-config.hand.bendAngle);
});
test('rendering clips to the logical game viewport before drawing the portrait',()=>{
    const calls=[];
    const context=new Proxy({canvas:{width:440,height:300}},{get:(o,key)=>key in o?o[key]:(...args)=>calls.push([key,...args])});
    const image={complete:true,naturalWidth:1000,naturalHeight:2000};
    drawPortraitGame(context,image,{displayHeight:1200},config,{hud:false});
    assert.ok(calls.findIndex(c=>c[0]==='clip')<calls.findIndex(c=>c[0]==='drawImage'));
    assert.deepEqual(calls.find(c=>c[0]==='rect'),['rect',0,0,config.width,config.height]);
});
test('unsupported placement expressions are reported instead of silently using stale defaults',()=>{
    const source=fs.readFileSync('src/data/player.ts','utf8').replace(/battleScale:\s*[\d.]+/,'battleScale: customScale()');
    assert.throws(()=>portraitPreviewConfig(programFor(root,{'src/data/player.ts':source}),root),/player.scale/);
});

test('smoke colour travels left to right across a moving seam on both layers',()=>{
    const sweep=smokeSweep();
    sweep.advance(true,190,380);
    assert.equal(sweep.progress,0.5);
    for (const mirror of [false,true]) {
        const gradients=[],rects=[],scales=[];
        const ctx={canvas:{width:100,height:40},save(){},restore(){},translate(){},scale(x){scales.push(x);},
            fillRect(...rect){rects.push(rect);},createLinearGradient(x,_,end){
                const stops=[];gradients.push([x,end,stops]);return {addColorStop(t,color){stops.push(color);}};
            }};
        tintSmoke(ctx,'#001122','#334455',sweep,0.25,mirror);
        assert.equal(ctx.globalCompositeOperation,'source-atop');
        assert.deepEqual(scales,mirror?[-1]:[]);
        assert.deepEqual(rects,[[0,0,75,40],[75,0,25,40]]);
        for(const [i,[x,end,stops]] of gradients.entries()){
            assert.ok(Math.abs((x+end)/2+25-i*100-50)<1e-6);
            assert.equal(stops[0],'rgb(0,17,34)');
            assert.equal(stops.at(-1),'rgb(51,68,85)');
        }
    }
    sweep.advance(false,190,380);
    assert.equal(sweep.progress,1);
    assert.equal(sweep.enemy,true);
    sweep.advance(false,95,380);
    assert.equal(sweep.enemy,false);
    assert.equal(sweep.progress,0.25);
    sweep.advance(true,0,0);
    assert.equal(sweep.progress,1);
    assert.equal(sweep.enemy,true);
});
