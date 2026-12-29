import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
function load(file, dependencies = {}) {
  const result = {};
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  new Function('require', 'exports', js)(id => { if (!(id in dependencies)) throw Error(id); return dependencies[id]; }, result);
  return result;
}
const crop = load('src/ui/conversationCrop.ts',{'./layout':{SCREEN_HEIGHT:720}});
const data = load('src/data/conversationTransitions.ts');
const logic = load('src/models/conversationTransition.ts', { '../data/conversationTransitions': data });
const { backgroundTransitionSettings: settings, backgroundTransitionFrame: frame, backgroundRevealRadius: radius } = logic;
test('radial center, feather and duration stay bounded; the solid disk reaches every corner', () => {
  const s = settings({ type: 'radial', originX: 1/3, originY: 0.75, feather: 0.16 });
  assert.equal(s.duration, 1800); assert.equal(s.showText, true);
  const r = radius(1280, 720, s.originX, s.originY, s.feather);
  for (const x of [0, 1280]) for (const y of [0,720]) assert.ok(r * (1-s.feather) >= Math.hypot(x-1280*s.originX,y-720*s.originY)-1e-8);
  assert.deepEqual(settings({ type:'flash', duration:-1, originX:-1, originY:2, feather:1, showText:false }), { type:'flash',duration:0,totalDuration:0,shakeStartMs:0,shakeDurationMs:0,originX:0,originY:1,feather:0.9,showText:false });
});
test('two short flashes precede a pause and a long flash; image swaps only under full cover', () => {
  for (const p of [0,0.12,0.26,0.44,1]) assert.equal(frame('flash',p).alpha,0);
  for (const p of [0.04,0.18,0.66,0.7,0.76]) assert.equal(frame('flash',p).alpha,1);
  assert.equal(frame('flash',0.69).swapped,false); assert.equal(frame('flash',0.7).swapped,true);
  for (const kind of ['fade','blink']) { assert.equal(frame(kind,0.49).alpha,1);assert.equal(frame(kind,0.51).alpha,1);assert.equal(frame(kind,0.49).swapped,false);assert.equal(frame(kind,0.51).swapped,true); }
});
class Node {
  active=true; visible=true; alpha=1;
  frame={source:{height:720},cutHeight:720};
  setFrame(frame){this.frame=frame;return this;}
  setTint(v){this.tint=v;return this;} clearTint(){this.tint=undefined;return this;}
  setPosition(x,y){this.x=x;this.y=y;return this;} setScale(v){this.scaleX=v;return this;}
  setAlpha(v){this.alpha=v;return this;} setVisible(v){this.visible=v;return this;}
  setDisplaySize(w,h){this.width=w;this.height=h;return this;} setOrigin(){return this;} setX(){return this;}
  fillGradientStyle(){return this;} fillPoints(pts){this.points=pts;return this;}
  createGeometryMask(){return new Node();}
  clear(){return this;} fillStyle(){return this;} fillRect(){return this;}
  setMask(mask){this.mask=mask;return this;} clearMask(){this.mask=undefined;return this;}
  destroy(){this.active=false;}
}
test('battle frame captures visible objects below the conversation in depth order at HD and FHD',()=>{
  const {captureConversationBattle}=load('src/ui/conversationBackgroundTransition.ts',{
    phaser:{},'./layout':{SCREEN_WIDTH:1280,SCREEN_HEIGHT:720},'../data/conversationTransitions':data,
    './conversationCrop':crop,'../models/conversationTransition':logic});
  for(const zoom of [1,1.5]){
    const root={depth:5500}, drawn=[], camera={zoom};
    const object=(depth,visible=true)=>({x:depth,y:42,depth,setPosition(){},willRender:c=>visible&&c===camera});
    const tex={key:'screen',camera:{setZoom(z){assert.equal(z,zoom);return this;},centerOn(x,y){assert.deepEqual([x,y],[640,360])}},
      beginDraw(){},batchDraw(o,x,y){drawn.push([o.depth,x,y]);},endDraw(){this.complete=true;}};
    const scene={game:{canvas:{width:1280*zoom,height:720*zoom}},cameras:{main:camera},
      children:{list:[object(6000),root,object(300),object(1),object(52,false)],depthSort(){this.list.sort((a,b)=>a.depth-b.depth);}},
      textures:{addDynamicTexture(_,w,h){assert.deepEqual([w,h],[1280*zoom,720*zoom]);return tex;},remove(key){assert.equal(key,tex.key);tex.removed=true;}},
      add:{image:(x,y,key)=>({setDisplaySize:(w,h)=>[x,y,key,w,h]})}};
    const frame=captureConversationBattle(scene,root);
    assert.equal(tex.complete,true);assert.deepEqual(drawn,[[1,1,42],[300,300,42]]);
    assert.deepEqual(frame.image(),[640,360,'screen',1280,720]);
    frame.release();assert.equal(tex.removed,true);
  }
});
function harness(type, webgl=true, shared, onRewind) {
  const nodes=[],textures=new Set(),tweens=[];let completions=0;
  const scene={sys:{game:{renderer:{type:webgl?2:1}}},textures:{exists:()=>false,createCanvas(key){textures.add(key);return {context:{createRadialGradient(){return {addColorStop(){}};},beginPath(){},arc(){},fill(){}},refresh(){}};},remove(key){textures.delete(key);}},make:{graphics(){const n=new Node();nodes.push(n);return n;},image(){const n=new Node();nodes.push(n);return n;}},add:{graphics(){const n=new Node();nodes.push(n);return n;}},tweens:{add(config){const tween={...config,remove(){this.removed=true;}};tweens.push(tween);return tween;}}};
  const previous=new Node(),next=new Node(),root={list:[next,previous],getIndex(n){return this.list.indexOf(n);},moveTo(n,index){this.list.splice(this.getIndex(n),1);this.list.splice(index,0,n);},addAt(n,index){this.list.splice(index,0,n);}};
  if (shared) previous.frame=next.frame=shared;
  const module=load('src/ui/conversationBackgroundTransition.ts',{'phaser':{default:{WEBGL:2,Display:{Masks:{BitmapMask:class {destroy(){this.destroyed=true;}}}}}},'./layout':{SCREEN_WIDTH:1280,SCREEN_HEIGHT:720},'../data/conversationTransitions':data,'./conversationCrop':crop,'../models/conversationTransition':logic});
  const handle=module.transitionConversationBackground(scene,root,previous,next,typeof type==="string" ? {type} : type,()=>completions++,onRewind);
  return {handle,previous,next,root,nodes,textures,tweens,get completions(){return completions;}};
}
test('all transitions keep the previous image until completion and dispose their temporary resources', () => {
  for (const type of ['crossfade','radial','flash','pageTurn','fade','blink','jaggedPan','wake','rewind','faint']) {
    const h=harness(type); assert.equal(h.previous.active,true); assert.equal(h.completions,0);
    const t=h.tweens[0];t.targets.progress=0.8;t.onUpdate();t.onComplete();
    assert.equal(h.previous.active,false); assert.equal(h.next.active,true); assert.equal(h.next.alpha,1);assert.equal(h.next.visible,true);
    assert.equal(h.next.mask,undefined);assert.equal(h.textures.size,0);assert.ok(h.nodes.every(n=>!n.active));assert.equal(h.completions,1);
  }
});
test('finishing a transition on click reveals the next frame exactly once', () => {
  for (const type of ['rewind','faint','radial','flash','pageTurn']) {
    const h=harness(type);
    h.handle.finish();h.handle.finish();h.tweens[0].onComplete();
    assert.equal(h.completions,1);
    assert.equal(h.previous.active,false);assert.equal(h.next.visible,true);assert.equal(h.next.alpha,1);
    assert.equal(h.next.mask,undefined);assert.equal(h.textures.size,0);
  }
});
test('crossfade reveals the opaque new image beneath the old one without an overlay', () => {
  const h = harness('crossfade');
  const t = h.tweens[0];
  assert.equal(t.duration, data.CONVERSATION_TRANSITIONS.durations.crossfade);
  for (const progress of [0, 0.5, 1]) {
    t.targets.progress = progress;
    t.onUpdate();
    assert.equal(h.previous.alpha, 1 - progress);
    assert.equal(h.next.alpha, 1);
    assert.deepEqual(h.root.list, [h.next, h.previous]);
  }
});
test('cancellation releases the radial mask and never completes a disposed conversation', () => {
  const h=harness('radial');assert.equal(h.textures.size,1);
  h.handle.cancel();h.handle.cancel();assert.equal(h.textures.size,0);assert.equal(h.completions,0);assert.ok(h.tweens[0].removed);
  const canvas=harness('radial',false);assert.equal(canvas.textures.size,0);canvas.tweens[0].targets.progress=0.5;canvas.tweens[0].onUpdate();assert.equal(canvas.next.alpha,0.5);canvas.handle.cancel();
});

test('shake begins on the rising edge, continues through the exchange and restores both shared frames', () => {
  for (const cancel of [true,false]) {
    const original={source:{height:944},cutHeight:891,cutWidth:1584,cutX:0,cutY:26.5,
      clone(){return {...this,setSize(w,h,x,y){this.cutY=y;},destroy(){this.destroyed=true;}};}};
    const h=harness({type:'flash',duration:800,shakeStartMs:352,shakeDurationMs:500},true,original), moving=h.next.frame, tween=h.tweens[0];
    assert.notEqual(moving,original);
    assert.notEqual(moving,h.previous.frame);
    assert.equal(tween.duration,852);
    function offset(ms) {
      const progress=ms/tween.duration;
      tween.targets.progress=progress; tween.onUpdate();
      assert.equal(original.cutY,26.5);
      assert.equal(h.previous.frame.cutY,moving.cutY);
      return Math.round((original.cutY-moving.cutY)*720/891);
    }
    for (const ms of [0,32,144,352]) assert.equal(offset(ms),0);
    assert.ok(offset(410)>0);
    assert.equal(h.previous.visible,true);
    offset(561);
    assert.equal(h.previous.visible,false);
    assert.deepEqual([.32,.51,.7,.88].map(t=>offset(352+500*t)),[12,-9,6,-3]);
    if (cancel) h.handle.cancel();
    else {assert.equal(offset(852),0);tween.onComplete();}
    assert.equal(h.next.frame,original);
    assert.equal(moving.destroyed,true);
  }
});
test('extreme crop settings stay inside the artwork on every frame', () => {
  for (const position of [0,50,54,73,100]) {
    const original={source:{height:960},cutHeight:900,cutWidth:1600,cutX:0,cutY:60*position/100,
      clone(){return {...this,setSize(w,h,x,y){this.cutY=y;},destroy(){}};}};
    const h=harness({type:'cut',shakeDurationMs:500},false,original), tween=h.tweens[0];
    assert.equal(h.previous.visible,false);
    assert.equal(tween.duration,500);
    assert.equal(h.nodes.length,0);
    assert.notEqual(h.next.frame,original);
    for(let n=0;n<=100;n++) {
      tween.targets.progress=n/100; tween.onUpdate();
      assert.ok(h.next.frame.cutY>=0 && h.next.frame.cutY<=60);
    }
    assert.equal(h.next.frame.cutY,original.cutY);
    h.handle.cancel();
    assert.equal(harness('flash',true,original).next.frame,original);
  }
});

test('shake and transition clocks can run independently', () => {
  const image={source:{height:800},cutHeight:720,cutWidth:1280,cutX:0,cutY:40,
    clone(){return {...this,setSize(w,h,x,y){this.cutY=y;},destroy(){}};}};
  const h=harness({type:'crossfade',duration:200,shakeStartMs:300,shakeDurationMs:500},true,image);
  const t=h.tweens[0];
  assert.equal(t.duration,800);
  t.targets.progress=.3; t.onUpdate();
  assert.equal(h.previous.alpha,0);
  assert.equal(h.next.frame.cutY,40);
  t.targets.progress=460/800; t.onUpdate();
  assert.equal(h.next.frame.cutY,28);
  assert.equal(h.previous.frame,image);
  h.handle.cancel();
  assert.equal(settings({type:'flash',duration:800,shakeStartMs:900}).totalDuration,800);
  assert.equal(settings({type:'cut',shakeDurationMs:500}).totalDuration,500);
});

test('a full-height image retains the flash without a hidden shake delay', () => {
  const h=harness({type:'flash',duration:800,shakeStartMs:352,shakeDurationMs:500});
  const t=h.tweens[0];
  assert.equal(t.duration,800);
  t.targets.progress=.71; t.onUpdate();
  assert.equal(h.previous.visible,false);
  t.onComplete();
  assert.equal(h.completions,1);
});

test('upward pan and waking cover the whole viewport and finish clear',()=>{
  const edge=p=>logic.jaggedWipe(p,1280,720).slice(1,-1);
  assert.ok(edge(0).every(p=>p.y>=720));
  assert.ok(edge(1).every(p=>p.y<=0));
  assert.ok(edge(.5).every((p,i)=>p.y<edge(.4)[i].y));
  const at=data.CONVERSATION_TRANSITIONS.wakeDarkAt;
  assert.equal(logic.wakeWipe(0,720).alpha,0);
  assert.equal(logic.wakeWipe(at-.001,720).swapped,false);
  assert.equal(logic.wakeWipe(at,720).edge,720);
  const end=logic.wakeWipe(1,720);
  assert.ok(end.edge+end.width<=1e-8);
});
test('shake tracks start on cue, pass through configured points and settle',()=>{
  for(const pattern of ['bounce','tremble']){
    const s=settings({type:'cut',shakeStartMs:200,shakeDurationMs:800,shakePattern:pattern});
    const y=t=>logic.conversationMotion(s,t,pattern,1280).y;
    assert.equal(y(199),0);
    for(const f of data.CONVERSATION_TRANSITIONS[pattern+'Frames'])assert.ok(Math.abs(y(200+800*f.at)-f.y)<1e-6);
    assert.equal(y(1001),0);
  }
});

test('delay offsets exchange only; even an uncropped background can shake horizontally',()=>{
  const c={type:'crossfade',delayMs:500,duration:200,shakePattern:'horizontal',shakeDurationMs:500};
  const h=harness(c),t=h.tweens[0];
  assert.equal(t.duration,700);
  assert.equal(logic.conversationMotion(settings(c),160,'horizontal',1280).x,12);
  assert.equal(logic.conversationMotion(settings(c),160,'horizontal',1280).y,0);
  t.targets.progress=400/700; t.onUpdate(); assert.equal(h.previous.alpha,1);
  t.targets.progress=600/700; t.onUpdate(); assert.equal(h.previous.alpha,.5);
  h.handle.cancel();
  const cut=harness({type:'cut',delayMs:190});
  assert.equal(cut.previous.visible,true);assert.equal(cut.tweens[0].duration,190);
});
test('clock fades after reaching twelve and blackout fully covers the image swap',()=>{
  assert.equal(logic.rewindFrame(0).sweep,0);
  const stop=logic.rewindFrame(1850/1950);
  assert.equal(stop.sweep,1);assert.equal(stop.angle,-Math.PI*2);
  assert.equal(logic.rewindFrame(1).opacity,0);
  assert.equal(logic.faintFrame(.72).dark,1);assert.equal(logic.faintFrame(1).blur,0);
  assert.equal(logic.faintFrame(.7).swapped,false);assert.equal(logic.faintFrame(.73).swapped,true);
});
test('independent page effects have two diminishing beats, optional delays and stable random paths',()=>{
  const flash={damageColor:1,orgasmColor:2,tintRatio:.45,maxTintDuration:72,damageFlashCount:2,damageCycleDuration:160};
  const page={heartbeat:{cycleMs:1000,delayMs:200},pageFlash:{type:'pleasure',delayMs:50},pageMotion:{pattern:'breath'}};
  const sample=(ms,seed=1)=>logic.pageFrame(page,ms,flash,seed);
  assert.equal(sample(150).scale,1);assert.equal(sample(300).y,16);
  assert.equal(sample(50).color,2);assert.equal(sample(130).color,undefined);
  assert.ok(sample(218).power>sample(398).power&&sample(398).power>.5);
  assert.equal(sample(1200).blur,0);assert.equal(sample(1200).scale,1);
  for(const pattern of ['thrust','tremor']){
    page.pageMotion={pattern,delayMs:100};
    assert.equal(sample(99).y,0);
    const run=seed=>Array.from({length:80},(_,i)=>sample(9000+i*10,seed).y);
    assert.deepEqual(run(4),run(4));assert.notDeepEqual(run(4),run(5));
    assert.ok(Math.min(...run(4))<-7);
  }
});

test('page-local effects release their listeners and transforms on page advance or natural completion',()=>{
  const {playPageEffects}=load('src/ui/conversationPageEffects.ts',{
    '../data/ui':{PLAYER_PORTRAIT_FLASH:{damageColor:1,damageCycleDuration:160,damageFlashCount:2,tintRatio:.45,maxTintDuration:72}},
    './layout':{SCREEN_WIDTH:1280,SCREEN_HEIGHT:720},'./conversationCrop':crop,'../models/conversationTransition':logic,
  });
  const scenery=new Node(),portrait=new Node().setPosition(145,47).setScale(.8),img=new Node();
  portrait.list=[new Node()];
  let tick;
  const scene={events:{on:(_,fn)=>tick=fn,off:()=>tick=undefined},sys:{renderer:{}}};
  const stop=playPageEffects(scene,scenery,img,img,portrait,{
    heartbeat:{vignette:'none'},pageMotion:{pattern:'tremor'},pageFlash:{type:'damage'}
  });
  tick(0,50);
  assert.ok(scenery.scaleX>1);
  assert.equal(portrait.list[0].tint,1);
  stop();stop();
  assert.equal(tick,undefined);assert.equal(scenery.scaleX,1);assert.equal(portrait.list[0].tint,undefined);
  assert.deepEqual([portrait.x,portrait.y,portrait.scaleX],[145,47,.8]);
  playPageEffects(scene,scenery,undefined,img,undefined,{pageMotion:{pattern:'breath'}});
  tick(0,300);assert.equal(img.y,376);
  tick(0,300);assert.equal(scenery.y,0);assert.equal(tick,undefined);
});

test('rewind waits for the exchange delay, fires once and follows the duration',()=>{
  for(const enabled of [true,false]){
    const calls=[];
    const h=harness({type:'rewind',delayMs:500,duration:975,rewindSound:enabled},false,undefined,c=>calls.push(c));
    const t=h.tweens[0];
    const at=ms=>{t.targets.progress=ms/t.duration;t.onUpdate();};
    at(499);assert.deepEqual(calls,[]);
    at(501);at(505);at(1100);
    assert.equal(calls.length,enabled?1:0);
    if(enabled){assert.equal(calls[0].rate,2);assert.ok(Math.abs(calls[0].offset-1)<1e-8);}
    h.handle.cancel();
  }
  assert.equal(logic.rewindCue({},settings({type:'rewind',duration:0})),undefined);
  assert.equal(logic.rewindCue({},settings({type:'fade'})),undefined);
});

test('heartbeat cue and pulse use the same variant on every cycle, after seeking and with audio disabled',()=>{
  const files=[160,180,200].map(n=>'sigil-smooth-'+n);
  const page={heartbeat:{delayMs:350,cycleMs:1250,count:0}};
  const seen=new Set();
  const sample=ms=>logic.pageFrame(page,ms,{},888,files);
  assert.equal(sample(349).pulse,undefined);
  for(let i=0;i<30;i++){
    const start=350+i*1250, cue=sample(start).pulse;
    assert.equal(cue.index,i);
    assert.equal(cue.file,'sigil-smooth-'+cue.secondMs);
    seen.add(cue.secondMs);
    assert.equal(sample(start+18).power,1);
    assert.equal(sample(start+cue.secondMs).power,0);
    assert.equal(sample(start+cue.secondMs+18).power,.62);
    assert.equal(sample(start+970).power,0);
  }
  assert.equal(seen.size,3);
  const prev=sample(401);
  page.heartbeat.sound=false;
  assert.deepEqual(sample(401),prev);
  page.heartbeat.count=2;
  assert.equal(sample(2850).pulse,undefined);
});

test('heartbeat callback plays each cycle once without catch-up bursts or sounds after stop',()=>{
  const {playPageEffects}=load('src/ui/conversationPageEffects.ts',{
    '../data/ui':{PLAYER_PORTRAIT_FLASH:{}},'./layout':{SCREEN_WIDTH:1280,SCREEN_HEIGHT:720},
    './conversationCrop':crop,'../models/conversationTransition':logic
  });
  let tick;
  const scene={events:{on:(_,fn)=>tick=fn,off:()=>tick=undefined}};
  for(const sound of [true,false]){
    const cues=[];
    const stop=playPageEffects(scene,new Node(),undefined,undefined,undefined,
      {heartbeat:{vignette:'none',sound,count:0,delayMs:50}},['sigil-smooth-200'],cue=>cues.push(cue.index));
    tick(0,49);assert.deepEqual(cues,[]);
    tick(0,1);tick(0,200);tick(0,680);tick(0,1800);
    assert.deepEqual(cues,sound?[0,1,3]:[]);
    stop();assert.equal(tick,undefined);
  }
});

test('page motion and transition share vertical room, with each owner restoring independently',()=>{
  const original={source:{height:800},cutHeight:720,cutWidth:1280,cutX:0,cutY:40,
    clone(){return {...this,setSize(w,h,x,y){this.cutY=y;},destroy(){this.destroyed=true;}};}};
  for(const reverse of [false,true]){
    const img=new Node().setFrame(original), a=crop.movableCrop(img), b=crop.movableCrop(img);
    a.move(30);b.move(20);assert.equal(img.frame.cutY,0);
    a.move(-60);b.move(-5);assert.equal(img.frame.cutY,80);
    a.move(10);assert.equal(img.frame.cutY,35);
    (reverse?b:a).restore();
    assert.equal(img.frame.cutY,reverse?30:45);
    (reverse?a:b).restore();assert.equal(img.frame,original);
  }
});
test('selected heartbeat variant keeps its second pulse when the seed changes',()=>{
  for(const intervalMs of [160,180,200])for(const seed of [0,17,391]){
    const pulse=logic.heartbeatCue({intervalMs},0,seed,[160,180,200].map(n=>'blackLove-smooth-'+n));
    assert.equal(pulse.file,'blackLove-smooth-'+intervalMs);
    assert.equal(pulse.secondMs,intervalMs);
  }
});
