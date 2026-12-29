import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import ts from 'typescript';

// Drive navigation with a virtual frame clock, without a renderer or browser.
const file = fs.readFileSync('src/ui/navigation.ts', 'utf8');
const source = ts.createSourceFile('navigation.ts', file, ts.ScriptTarget.Latest, true);
const logic = source.statements.filter(n => !ts.isImportDeclaration(n) && n.name?.text !== 'paintSelection')
  .map(n => n.getText(source)).join('\n');
const code = ts.transpileModule(logic, { compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.CommonJS} }).outputText;
function setup() {
  let now = 0;
  const frames = new Set(), calls = [];
  const target = {events:new EventEmitter()};
  const scene = {
    events:new EventEmitter(), game:{events:new EventEmitter()}, sys:{isActive:()=>true},
    scene:{key:'Source',get:()=>target,start:key=>calls.push(key),stop:key=>calls.push('stop '+key)},
  };
  const button = Object.assign(new EventEmitter(), {
    scene, active: true, type: 'Image', texture: {key:'rest'}, getBounds(){},
    setTexture(key){this.texture={key};},
  });
  const returns = [], removed = [];
  scene.textures = {
    createCanvas: key => ({key,context:{drawImage(){}},refresh(){}}),
    remove: key => removed.push(key),
  };
  scene.tweens = {add: config => {returns.push(config);return {stop(){}};}};

  const api = new Function('SCREEN_WIDTH','SCREEN_HEIGHT','exports','performance','requestAnimationFrame','cancelAnimationFrame','paintSelection',code+';return {...exports,holdPaint,drawSelectionImage};')(
    1280,720,{}, {now:()=>now}, f=>{frames.add(f);return f;}, f=>frames.delete(f),
    () => ({blackout:()=>calls.push('black'),hold:parent=>hold(button,{width:80,height:40},parent,{strokes:[],w:80}),paint:(p,dark)=>calls.push(['paint',p,dark]),reveal:p=>calls.push(['reveal',p]),remove:()=>calls.push('clear')}));
  const hold = api.holdPaint;
  const step = ms => {now+=ms;for(const f of [...frames]){frames.delete(f);f(now);}};
  return {api,scene,button,target,step,calls,returns,removed};
}

test('selection keeps the exact thumbnail crop and full overlay during blackout',()=>{
  const {api}=setup();
  for (const [x,y,w,h,width,height] of [[0,13,528,297,480,270],[0,0,1830,1133,370,229],[0,0,320,180,320,180]]) {
    const image={}, calls=[];
    const canvas={width,height,getContext:()=>({drawImage:(...args)=>calls.push(args)})};
    api.drawSelectionImage(canvas,{source:{image},cutX:x,cutY:y,cutWidth:w,cutHeight:h});
    assert.deepEqual(calls,[[image,x,y,w,h,0,0,width,height]]);
  }
});

test('rewind captures once and keeps the clock and reveal in sync at normal, Ctrl and click speed',()=>{
  const {api,scene,calls}=setup();
  const file=fs.readFileSync('src/ui/turnRewind.ts','utf8');
  const source=ts.createSourceFile('turnRewind.ts',file,ts.ScriptTarget.Latest,true);
  const logic=source.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(source)).join('\n');
  const script=ts.transpileModule(logic,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  let now=0,ctrl=false;
  const element=()=>({style:{},children:[],append(...children){
    for(const child of children){child.parentNode=this;this.children.push(child);}
  }});
  const layer={...element(),remove(){calls.push('remove')}};
  const surface={style:{},getContext:()=>({drawImage:src=>calls.push(src)}),animate(){}};
  const deps={exports:{},performance:{now:()=>now},document:{createElement:tag=>tag==='canvas'?surface:element()},
    minuteUrl:'minute.png',hourUrl:'hour.png',isControlKeyHeld:()=>ctrl,
    holdNavigation:api.holdNavigation,createTransitionLayer:()=>({layer,unbind(){calls.push('unbind')}}),
    TURN_REWIND_SE:'cue',beginExclusiveSe:cue=>{calls.push(cue);return ()=>calls.push('resume SE')},
    beginRewindBgm:()=>{calls.push('muffle');return ()=>calls.push('normal')}};
  scene.sys.pause=()=>calls.push('pause');
  const rewind=new Function(...Object.keys(deps),script+';return exports.playTurnRewind;')(...Object.values(deps));
  const {game,events}=scene;
  game.canvas={width:1280,height:720};
  rewind(scene,()=>{calls.push('restore');events.emit('shutdown')},()=>calls.push('resume base'));
  assert.deepEqual(calls,['pause','muffle','cue']);
  game.events.emit('postrender');
  game.events.emit('postrender');
  assert.deepEqual(calls,['pause','muffle','cue',game.canvas,'restore']);
  assert.ok(api.isNavigationInProgress(game));
  now=140; events.emit('render');
  assert.equal(layer.style.maskImage,undefined);
  const [frame,hands]=layer.children;
  assert.equal(surface.parentNode,frame);
  assert.equal(frame.style.maskImage,undefined);
  assert.deepEqual(hands.children.map(hand=>hand.src),['minute.png','hour.png']);
  const [minute,hour]=hands.children;
  for(const hand of hands.children)assert.match(hand.style.cssText,/transform-origin:50% 80%/);
  events.emit('create');
  now=170; events.emit('render');
  assert.equal(hands.style.opacity,'0.5');
  assert.match(minute.style.transform,/rotate\(-10\./);
  for(const [fraction,angle] of [[.25,270],[.5,180],[.75,90]]){
    now=120+(1850-120)*fraction;
    events.emit('render');
    assert.equal(frame.style.maskImage,`conic-gradient(black ${angle-1}deg, transparent ${angle+1}deg)`);
    assert.equal(minute.style.transform,`translate(-50%, -80%) rotate(${angle-360}deg)`);
    assert.equal(hour.style.transform,`translate(-50%, -80%) rotate(${(angle-360)/12}deg)`);
    assert.equal(hands.style.opacity,'1');
  }
  assert.equal(calls.includes('resume base'),false);
  now=1850; events.emit('render');
  assert.equal(frame.style.display,'none');
  assert.equal(hands.style.opacity,'1');
  now=1900; events.emit('render');
  assert.equal(hands.style.opacity,'0.5');
  assert.match(minute.style.transform,/rotate\(-360deg\)/);
  assert.match(hour.style.transform,/rotate\(-30deg\)/);
  assert.ok(api.isNavigationInProgress(game));
  now=1950; events.emit('render');
  assert.equal(api.isNavigationInProgress(game),false);
  assert.deepEqual(calls.slice(5),['resume SE','normal','unbind','remove','resume base']);
  assert.equal(events.listenerCount('render'),0);
  assert.equal(game.events.listenerCount('destroy'),0);

  // Retrying starts over an already restored battle. It must neither pause nor copy it.
  calls.length=0;
  layer.children.length=0;
  rewind(scene,()=>assert.fail('second restore'),()=>calls.push('resume base'),true);
  assert.deepEqual(calls,['muffle','cue']);
  assert.equal(game.events.listenerCount('postrender'),0);
  const [black,clock]=layer.children;
  assert.equal(black.children.length,0);
  now+=120+(1850-120)/2; events.emit('render');
  assert.match(black.style.maskImage,/black 179deg/);
  assert.match(clock.children[0].style.transform,/rotate\(-180deg\)/);
  now=3800; events.emit('render');
  now+=100; events.emit('render');
  assert.equal(calls.at(-1),'resume base');
  assert.equal(api.isNavigationInProgress(game),false);

  ctrl=true;
  layer.children.length=0;
  rewind(scene,()=>assert.fail('second restore'),()=>calls.push('accelerated'),true);
  const [fastFrame,fastHands]=layer.children;
  now+=(120+(1850-120)/2)/2; events.emit('render');
  assert.match(fastFrame.style.maskImage,/black 179deg/);
  ctrl=false;
  layer.onpointerdown({button:0,preventDefault(){}});
  now+=40; events.emit('render');
  assert.ok(fastFrame.style.display!=='none');
  assert.match(fastHands.children[0].style.transform,/rotate\(-279/);
  now+=40; events.emit('render');
  assert.match(fastHands.children[0].style.transform,/rotate\(-360deg\)/);
  now+=100; events.emit('render');
  assert.equal(calls.at(-1),'accelerated');
  assert.equal(layer.onpointerdown,null);
});

test('initial title holds black for the button paint, reveals from the sigil and releases the cover',()=>{
  const {api,scene,step,removed}=setup();
  const fills=[], gradients=[];
  const context={
    scale(){},clearRect(){},
    fillRect(...rect){fills.push([this.fillStyle,...rect])},
    createRadialGradient(...args){gradients.push(args);return {addColorStop(){}}},
  };
  scene.textures.createCanvas=key=>({key,context,refresh(){}});
  const cover=Object.assign(new EventEmitter(),{
    setDisplaySize(w,h){assert.deepEqual([w,h],[1280,720]);return this},
    destroy(){this.emit('destroy')},
  });
  scene.add={image:(x,y,key)=>{cover.key=key;return cover}};
  const tick=ms=>{step(ms);scene.events.emit('update')};
  step(900);
  const x=686,y=938*1280/1920;
  api.revealInitialBackground(scene,{x,y},900);
  tick(175);
  assert.deepEqual(fills,[['#000',0,0,1280,720]]);
  tick(150);
  const outer=0.75*(Math.hypot(x,y)+170);
  assert.deepEqual(gradients,[[x,y,outer-170,x,y,outer]]);
  assert.deepEqual(removed,[]);
  tick(150);
  assert.deepEqual(removed,[cover.key]);
  assert.equal(scene.events.listenerCount('update'),0);
});

test('ordinary events stay immediate, only panel opens wait for paint and reject repeated activation',()=>{
  const {api,scene,button,step,calls}=setup();
  api.activateButton(button,()=>calls.push('toggle'));
  api.openPanel(scene,()=>calls.push('no button'));
  api.activateButton(button,()=>api.openPanel(scene,()=>calls.push('dialog')));
  api.activateButton(button,()=>calls.push('repeat'));
  assert.deepEqual(calls,['toggle','no button']);
  step(110);
  assert.equal(api.isNavigationInProgress(scene.game),true);
  assert.deepEqual(calls.slice(2),[['paint',110/175,false]]);
  step(65);
  assert.equal(api.isNavigationInProgress(scene.game),false);
  assert.deepEqual(calls.slice(3),[['paint',1,false],'dialog','clear']);
  api.activateButton(button,()=>calls.push('settings'),true);
  step(175);
  assert.deepEqual(calls.slice(-2),['settings','clear']);
});

for(const event of ['create','resume']) test('arbitrary destination waits for '+event+' and first render',()=>{
  const {api,scene,button,target,step,calls}=setup();
  api.activateButton(button,()=>api.startScreen(scene,'FutureMap'));
  step(175);
  assert.deepEqual(calls,[['paint',1,true],'FutureMap']);
  scene.events.emit('shutdown');
  target.events.emit('render');
  step(1000);
  assert.equal(calls.at(-1),'FutureMap');
  target.events.emit(event);
  target.events.emit('render');
  step(300);
  assert.deepEqual(calls.slice(-2),[['reveal',1],'clear']);
  assert.equal(target.events.listenerCount('shutdown'),0);
});

test('fresh screen entrance runs during paint, while a resumed screen has no entrance',()=>{
  const {api,scene,button,target,step,calls}=setup();
  const file=fs.readFileSync('src/scenes/TitleScene.ts','utf8');
  const src=ts.createSourceFile('TitleScene.ts',file,ts.ScriptTarget.Latest,true);
  const entrance=src.statements.find(ts.isClassDeclaration).members.find(n=>n.name?.getText(src)==='beginEntrance');
  const js=ts.transpileModule('class Title {'+entrance.getText(src)+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  target.beginEntrance=new Function('playSe','beginTitleIgnition',js+';return Title.prototype.beginEntrance;')(
    sound=>calls.push(sound),()=>{calls.push('ignite');return ()=>calls.push('release')});
  let saved;
  api.activateButton(button,()=>{saved=api.deferButtonAction(()=>api.startScreen(scene,'TitleScene'))});
  assert.deepEqual(calls,[]);
  saved();assert.deepEqual(calls,['black','titleNeon','ignite']);
  step(70);assert.deepEqual(calls.at(-1),['paint',.4,false]);
  step(105);assert.deepEqual(calls.slice(-2),[['paint',1,false],'TitleScene']);
  target.events.emit('create');target.events.emit('render');step(300);
  assert.deepEqual(calls.slice(-2),['release','clear']);
  api.activateButton(button,()=>api.navigate(scene,()=>calls.push('resume'),'TitleScene'));
  step(175);target.events.emit('resume');target.events.emit('render');step(300);
  assert.deepEqual(calls.slice(-4),[['paint',1,true],'resume',['reveal',1],'clear']);
  assert.equal(calls.filter(c=>c==='ignite').length,1);
});

test('scene shutdown cancels an uncommitted navigation',()=>{
  const {api,scene,button,step,calls}=setup();
  api.activateButton(button,()=>api.startScreen(scene,'FutureMap'));
  scene.events.emit('shutdown');
  step(1000);
  assert.deepEqual(calls,['clear']);
});

test('nested panels keep the painted button until the original input scope returns',()=>{
  const {api,button,scene,step,returns,removed}=setup();
  const settings = {};
  api.activateButton(button,()=>api.syncPanelScope(scene,settings),true);
  step(175);
  const ink=button.texture.key;
  assert.match(ink,/^panel-paint-/);
  api.syncPanelScope(scene,{});
  api.syncPanelScope(scene,settings);
  assert.equal(returns.length,0);
  api.syncPanelScope(scene,undefined);
  assert.equal(returns.length,1);
  assert.equal(button.texture.key,ink);
  returns[0].onComplete();
  assert.equal(button.texture.key,'rest');
  assert.deepEqual(removed,[ink]);
});

test('save preview suspends the settings colour, resume restores it, destruction disposes it',()=>{
  const {api,button,scene,step,returns,removed}=setup();
  const settings={};
  api.activateButton(button,()=>api.syncPanelScope(scene,settings),true);
  step(175);
  const ink=button.texture.key;
  const slot={scene,getBounds(){}};
  api.activateButton(slot,()=>api.navigate(scene,()=>api.syncPanelScope(scene,undefined),'Save'));
  step(175);
  assert.equal(button.texture.key,'rest');
  assert.equal(returns.length,0);
  api.syncPanelScope(scene,settings);
  assert.equal(button.texture.key,ink);
  button.emit('destroy',button);
  api.syncPanelScope(scene,undefined);
  assert.equal(returns.length,0);
  assert.deepEqual(removed,[ink]);
});

test('repaint erases the original strokes and reveals the new strokes from left to right',()=>{
  const file=fs.readFileSync('src/ui/crayonMaterial.ts','utf8');
  const src=ts.createSourceFile('crayonMaterial.ts',file,ts.ScriptTarget.Latest,true);
  const logic=src.statements.filter(n=>['drawStrokes','repaintButton'].includes(n.name?.text))
    .map(n=>n.getText(src)).join('\n');
  const code=ts.transpileModule(logic,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  const draws=[];
  const context=()=>({
    canvas:{width:200,height:40}, globalCompositeOperation:'source-over',
    clearRect(){},save(){},restore(){this.globalCompositeOperation='source-over';},
    drawImage(image,sx,sy){draws.push([this.globalCompositeOperation,image,sx,sy]);},
  });
  const ctx=context(),brush=context(),layer={getContext:()=>brush};
  const scene={textures:{get:()=>({getSourceImage:()=> 'coverage'})}};
  const repaint=new Function('exports','buttonLayer','coverageKey','width','height','frames',
    code+';return exports.repaintButton;')({},()=>layer,'coverage',96,28,8);
  const stroke=(x,y,variant)=>({x,y,w:100,h:20,variant});
  const old={image:'old',art:{w:200,strokes:[stroke(0,0,3),stroke(100,0,4),stroke(0,20,5)]}};
  const fresh={image:'new',art:{w:200,strokes:[stroke(0,0,4),stroke(100,0,5),stroke(0,20,3)]}};
  repaint(scene,ctx,old,fresh,0);
  assert.deepEqual(draws.splice(0),[['source-over','old',0,0]]);
  repaint(scene,ctx,old,fresh,.25);
  assert.deepEqual(draws.splice(0),[
    ['source-over','old',0,0],
    ['destination-out','coverage',384,84],['destination-out','coverage',384,140],
    ['source-over','coverage',384,112],['source-over','coverage',384,84],
    ['source-in','new',0,0],['source-over',layer,0,0],
  ]);
  repaint(scene,ctx,old,fresh,1);
  assert.deepEqual(draws,[['source-over','new',0,0]]);
});

test('restarting the same scene keeps the fade until its new render',()=>{
  const {api,button,scene,step,calls}=setup();
  scene.scene.get=()=>scene;
  api.activateButton(button,()=>api.startScreen(scene,scene.scene.key));
  step(175);
  scene.events.emit('shutdown');
  assert.deepEqual(calls,[['paint',1,true],'Source']);
  scene.events.emit('create');
  scene.events.emit('render');
  step(300);
  assert.deepEqual(calls.slice(-2),[['reveal',1],'clear']);
});

test('title ignition ends on the fifth beat and only the rear layer jitters for about half the time',()=>{
  const src=fs.readFileSync('src/ui/titleLogo.ts','utf8').replaceAll('import.meta.url',JSON.stringify(import.meta.url));
  const code=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  let seed=52,now=0,lit=0,counter;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const {playTitleLogo}=new Function('exports','Math',code+';return exports;')({},Object.assign(Object.create(Math),{random}));
  const layers=[],timers=[];
  const scene={
    textures:{exists:()=>true},
    add:{image(x,y,key){
      const layer={x,y,key,visible:true,setScale(){return this;},setX(x){this.x=x;return this;},
        setTexture(key){this.key=key;return this;},setVisible(v){this.visible=v;return this;},setAlpha(a){this.alpha=a;return this;}};
      layers.push(layer);return layer;
    }},
    tweens:{addCounter:t=>counter=t,add(){}},
    time:{delayedCall:(delay,fn)=>timers.push({at:now+delay,fn})},
  };
  playTitleLogo(scene,()=>lit++);
  const [echo,,main]=layers, {x,y}=main;
  let peaks=0,bright=false;
  for(let ms=0;ms<counter.duration;ms++){
    counter.onUpdate({getValue:()=>ms});
    if(!bright && main.alpha>.95)peaks++;
    bright=main.alpha>.95;
  }
  assert.equal(peaks,4);
  assert.equal(lit,0);
  assert.equal(timers.length,0);
  counter.onComplete();
  assert.equal(main.alpha,1);
  assert.equal(lit,1);
  let visible=0,strong=0;
  for(let i=0;i<4000;i++){
    timers.sort((a,b)=>a.at-b.at);
    const {at,fn}=timers.shift();
    if(echo.visible){
      visible+=at-now;
      if(echo.key==='title-glitch-strong')strong+=at-now;
    }
    now=at;fn();
    assert.equal(main.x,x);
    assert.equal(main.y,y);
    assert.equal(echo.y,y);
    assert.ok(Math.abs(echo.x-x)<=12);
  }
  assert.ok(visible/now>.47 && visible/now<.53);
  assert.ok(strong/visible>.25 && strong/visible<.35);
});

test('title ignition hands the same beat to the scene, even after a long load',()=>{
  const src=fs.readFileSync('src/ui/titleLogo.ts','utf8').replaceAll('import.meta.url',JSON.stringify(import.meta.url));
  const code=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  let now=0,lit=0,frame;
  const {beginTitleIgnition,playTitleLogo}=new Function('exports','performance','requestAnimationFrame','cancelAnimationFrame',code+';return exports;')(
    {},{now:()=>now},fn=>{frame=fn;return 1},()=>{frame=undefined});
  const overlays=[],images=[];
  const scene={events:new EventEmitter(),textures:{exists:()=>true,get:key=>({getSourceImage:()=>key})},
    add:{image:()=>{const img={setScale(){return this},setVisible(){return this},setAlpha(a){this.alpha=a;return this},destroy(){this.destroyed=true}};
      images.push(img);return img;}},
    tweens:{add(){}},time:{delayedCall(){}}};
  const stop=beginTitleIgnition(scene,key=>{const item={key,style:{}};overlays.push(item);return item},0);
  now=275;frame();playTitleLogo(scene,()=>lit++,0);
  assert.equal(lit,0);
  assert.equal(images[2].alpha,Number(overlays[1].style.opacity));
  assert.ok(images[2].alpha<1);
  now=410;frame();scene.events.emit('update');assert.equal(images[2].alpha,1);
  stop();assert.equal(frame,undefined);
  now=600;scene.events.emit('update');assert.equal(lit,1);
  assert.equal(scene.events.listenerCount('update'),0);
  now=1010;playTitleLogo(scene,()=>lit++,0);
  assert.equal(lit,2);assert.ok(images[4].destroyed);
});

test('title buttons finish together before the ending award, keeping an unavailable Load disabled',()=>{
  const file=fs.readFileSync('src/scenes/TitleScene.ts','utf8');
  const src=ts.createSourceFile('TitleScene.ts',file,ts.ScriptTarget.Latest,true);
  const method=src.statements.find(ts.isClassDeclaration).members.find(n=>n.name?.getText(src)==='drawMenu');
  const code=ts.transpileModule('class Title {'+method.getText(src)+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  const Title=new Function('Phaser',code+';return Title;')({Math:{Clamp:(x,l,h)=>Math.min(h,Math.max(l,x))}});
  const title=new Title(),captions=[];
  let tween;
  title.tweens={addCounter:t=>tween=t};
  let toggleCreated=false;
  title.createVisibilityToggle=()=>{toggleCreated=true;};
  title.createPrologueEndStatus=id=>id;
  title.menu={add:id=>captions.push(id)};
  const buttons=Array.from({length:5},(_,i)=>({
    bg:{input:{enabled:i!==2},disableInteractive(){this.input.enabled=false;},setInteractive(){this.input.enabled=true;},drawEntrance(p){this.progress=p;}},
    text:{setAlpha(a){this.alpha=a;}},
  }));
  title.drawMenu(buttons,'ending');
  for(const p of [0,.5,1]){
    tween.onUpdate({getValue:()=>p});
    assert.ok(buttons.every(({bg})=>bg.progress===p && !bg.input.enabled));
    assert.deepEqual(captions,[]);
    assert.equal(toggleCreated,false);
  }
  tween.onComplete();
  assert.equal(toggleCreated,true);
  assert.deepEqual(captions,['ending']);
  assert.ok(buttons.every(({text})=>text.alpha===1));
  assert.deepEqual(buttons.map(({bg})=>bg.input.enabled),[true,true,false,true,true]);
});

for (const {bootStart,priorAlpha} of [
  {bootStart:0,priorAlpha:0}, {bootStart:500,priorAlpha:.4}, {priorAlpha:1},
]) test(`title layers on ${bootStart===undefined?'return':'boot'} and third sigil tap from touch alpha ${priorAlpha}`,()=>{
  const raw=fs.readFileSync('src/ui/titleBackground.ts','utf8');
  const tree=ts.createSourceFile('titleBackground.ts',raw,ts.ScriptTarget.Latest,true);
  const methods=tree.statements.filter(ts.isFunctionDeclaration).map(n=>n.getText(tree)).join('\n');
  const code=ts.transpileModule(methods,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  let tap, zone, pulse, touch, fade, finishLine, pressB, releaseB, busy=false, bodyInput, pixelReads=0, touches=0, open=false, disposed=false, cancelled=false;
  const calls=[], reveals=[], events=new EventEmitter();
  const layers=[], warps=[], kicks=[];
  let finishReveal, topLayer;
  const inputs={
    logical: value => value,
    attachPointerLayer:(target,variants,crop,enabled)=>{
      assert.equal(target,scene);
      const side=warps.length?'l':'r';
      assert.deepEqual(variants.map(v=>[v.base.key,v.key]),[
        ['title-background','title-shake-'+side], ['title-touch','title-touch-shake-'+side],
        ['title-turned-on','title-turned-on-shake-'+side],
      ]);
      assert.equal(variants[2].base.visible,false);
      warps.push(enabled);
      return pointer=>{
        if(!enabled() || variants[0].key!==pointer.hitLayer)return false;
        const variant=variants.findLast(({base})=>base.active&&base.visible&&base.alpha>0);
        kicks.push(variant.key);return true;
      };
    },
    revealInitialBackground:(target,origin,start)=>{assert.equal(target,scene);layers.push(['cover',origin,start])},
    createSmog:(target,parent,fadeIn)=>{assert.equal(target,scene);assert.equal(parent,undefined);layers.push(['smog',fadeIn])},
    W:1280,H:720,PORTRAIT_SIGIL_EFFECT:{duration:1000},PLAYER_PORTRAIT_RENDERING:{transitionDuration:200},
    onPrimaryClick:(obj,fn)=>{if(obj.w===1280)releaseB=fn;else tap=fn},playSe:key=>calls.push(key),
    isSePlaying:()=>busy,pointerActionHandled:p=>p.handled,
    TitleVoice:class {
      isSigilPlaying=false;
      get canTouchB(){return !this.isSigilPlaying}
      touchB(){touches++}
      play(n,onPlaying){
        this.stop();calls.push(n);this.isSigilPlaying=true;onPlaying?.(true);
        finishLine=()=>{this.isSigilPlaying=false;onPlaying?.(false)};
      }
      stop(){finishLine?.();finishLine=undefined}
      dispose(){this.stop();disposed=true}
    },
    applySigilFrame:(image,width,count)=>calls.push([image.x,image.y,width,count]),
    transitionConversationBackground:(_,root,prev,next,cfg,complete)=>{
      assert.equal(next.visible,true);
      finishReveal=()=>{prev.active=false;complete()};
      reveals.push([prev.key,next.key,cfg]);return {cancel:()=>cancelled=true};
    },
  };
  const mouse={x:0,y:0,event:null};
  const input={mousePointer:mouse,isOver:true,pollRate:-1,setPollAlways(){this.pollRate=0},setPollRate(rate){this.pollRate=rate}};
  const position={setPosition(x,y){this.x=x;this.y=y;return this}};
  const root={...position,x:0,y:0,add(img){layers.push(img.key);if(img.key==='title-touch')touch=img},addAt(){},
    bringToTop(img){topLayer=img.key},sendToBack(img){assert.equal(img.key,topLayer);topLayer=undefined}};
  const scene={events,input,sys:{isActive:()=>true},textures:{getPixelAlpha(x,y,key){
    pixelReads++;assert.equal(key,'title-b-mask');return x===1343 && y===531 ? 1 : 0;
  }},add:{
    container:()=>root,
    image:(x,y,key)=>({...position,x,y,key,active:true,alpha:1,visible:true,setVisible(v){this.visible=v;return this},destroy(){assert.equal(key,'title-background');this.active=false},width:key==='title-sigil'?401:2206,height:key==='title-sigil'?134:1242,
      setAlpha(alpha){this.alpha=alpha;return this},setScale(scale){this.scale=scale;return this}}),
    zone:(x,y,w,h)=>zone={...position,x,y,w,h,on(event,fn){assert.equal(event,'pointerdown');pressB=fn},setInteractive(config){if(w===1280)bodyInput=config;return this},disableInteractive(){this.disabled=true}},
  },tweens:{
    addCounter:t=>pulse={...t,remove(){}},
    killTweensOf:img=>{assert.equal(img,touch);fade=undefined},
    add:t=>{assert.equal(t.targets,touch);assert.equal(fade,undefined);fade=t},
  }};
  const setup=new Function('exports',...Object.keys(inputs),code+';return exports.createTitleBackground;')({},...Object.values(inputs));
  setup(scene,()=>open,bootStart);
  const art=['title-background','title-touch'];
  assert.deepEqual(layers,bootStart===undefined ? [...art,['smog',false]]
    : [...art,['cover',{x:zone.x,y:zone.y},bootStart],['smog',true]]);
  assert.deepEqual(warps.map(enabled=>enabled()),[false,false]);
  tap();assert.deepEqual(calls,[]);
  const p={button:0,downTime:1,hitLayer:'title-shake-r'};
  assert.equal(bodyInput.useHandCursor,true);
  const hitB=x=>bodyInput.hitAreaCallback(bodyInput.hitArea,x,300);
  assert.equal(hitB(800),false,'no hand through a menu');
  const clickB=(down=800,up=down)=>{
    p.downTime++;
    if(hitB(down))pressB(p);
    if(hitB(up))releaseB(p);
  };
  pressB(p,800,300);open=true;releaseB(p,800,300); // dismissal cannot trigger the background
  assert.deepEqual(warps.map(enabled=>enabled()),[true,true]);
  busy=true;clickB();busy=false;
  p.handled=true;clickB();p.handled=false;
  assert.equal(hitB(800),true,'even alpha 1 shows the hand');
  assert.equal(pixelReads,1,'reuse the last mask pixel');
  assert.equal(hitB(801),false,'transparent pixels have no hand');
  clickB(801);clickB(800,801);clickB(801,800);
  assert.equal(touches,0);
  assert.deepEqual(kicks,[]);
  clickB();assert.equal(touches,1);
  p.hitLayer='title-shake-l';clickB();assert.equal(touches,2);
  assert.deepEqual(kicks,['title-shake-r','title-shake-l']);
  const tick=(frames=1)=>{for(let i=0;i<frames;i++)events.emit('update',0,1000/60)};
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6, [a,b].join(' != '));
  open=false;
  tick();assert.deepEqual([root.x,root.y],[0,0],'no mouse event yet');
  near(touch.scale,1280/1920);
  mouse.event={};
  tick(60);assert.deepEqual([root.x,root.y,input.pollRate],[0,0,-1],'wait for the menu to finish drawing');
  open=true;
  tick();near(Math.hypot(root.x,root.y),5);
  assert.equal(input.pollRate,0);
  const steps=[];
  for(let i=0;i<3;i++){
    tick(9);
    const before=[root.x,root.y];
    tick();steps.push(Math.hypot(root.x-before[0],root.y-before[1]));
  }
  assert.ok(5>steps[0] && steps[0]>steps[1] && steps[1]>steps[2] && steps[2]>0);
  near(steps[0]-steps[1],steps[1]-steps[2]);
  for(const x of [0,1279])for(const y of [0,719]){
    Object.assign(mouse,{x,y});tick(120);
    near(root.x,(x?-1:1)*143*1280/1920);
    near(root.y,y?-54:54);
    near(zone.x,686+root.x);near(zone.y,938*720/1080+root.y);
    assert.equal(bodyInput.hitAreaCallback({},800+root.x,300+root.y),true);
    assert.equal(hitB(800),false);
  }
  open=false;
  tick();assert.ok(root.x<0 && root.y<0,'menu eases the background back instead of jumping');
  tick(120);assert.deepEqual([root.x,root.y],[0,0]);
  Object.assign(mouse,{x:0,y:0});tick(120);assert.deepEqual([root.x,root.y],[0,0]);
  open=true;
  Object.assign(mouse,{x:1279,y:719});tick(120);
  const corner=[root.x,root.y];
  Object.assign(mouse,{x:0,y:0});tick();
  input.isOver=false;
  Object.assign(mouse,{x:-20,y:360});tick(150);
  near(root.x,-corner[0]);near(root.y,-corner[1]);
  assert.equal(input.pollRate,-1,'settle at the last in-bounds target');
  input.isOver=true;
  Object.assign(mouse,{x:1279,y:719});tick();
  near(Math.hypot(root.x+corner[0],root.y+corner[1]),5);
  let revealAt;
  for(let n=1;n<=3;n++){
    tick(100);
    const pressedAt=[zone.x,zone.y];
    if(n===3)revealAt={originX:zone.x/1280,originY:zone.y/720};
    tap();
    Object.assign(mouse,{x:640,y:360});tick(100);
    pulse.onUpdate({getValue:()=>.3});
    assert.deepEqual(calls.slice(-3),['sigil',n,[...pressedAt,401*1280/1920,n]]);
    Object.assign(mouse,{x:0,y:719});
    if(n<3){
      assert.equal(reveals.length,0);
      assert.deepEqual([touch.alpha,fade.alpha,fade.duration],[0,1,100]);
      touch.setAlpha(n===1?1:priorAlpha);
      if(n===1){
        assert.deepEqual(warps.map(enabled=>enabled()),[true,true]);
        busy=true;clickB();busy=false;
        assert.equal(kicks.at(-1),'title-touch-shake-l','sigil SE must not block the kick');
        assert.equal(touches,2);
        pressB(p);
        finishLine();
        releaseB(p);
        assert.equal(touches,2,'a click begun during the line must stay silent');
        assert.deepEqual([touch.alpha,fade.alpha,fade.duration],[1,0,100]);
        touch.setAlpha(0);
        assert.deepEqual(warps.map(enabled=>enabled()),[true,true]);
      }
    } else {
      if(priorAlpha<1){
        assert.equal(reveals.length,0);
        assert.deepEqual([touch.alpha,fade.alpha,fade.duration],[priorAlpha,1,100*(1-priorAlpha)]);
        touch.setAlpha(1);
        fade.onComplete();
      } else assert.equal(fade,undefined);
      assert.equal(reveals.length,1);
      assert.equal(topLayer,'title-turned-on');
      if(priorAlpha!==1){finishReveal();assert.equal(topLayer,undefined)}
    }
  }
  assert.ok(!zone.disabled);
  for(const n of [4,5]){
    tap();pulse.onUpdate({getValue:()=>.3});
    assert.deepEqual(calls.slice(-3),['sigil',n,[zone.x,zone.y,401*1280/1920,2]]);
  }
  open=false;tap();open=true;
  assert.equal(calls.length,15);
  clickB();assert.equal(touches,2,'repeat sigil line keeps priority after the reveal');
  assert.deepEqual(kicks,['title-shake-r','title-shake-l','title-touch-shake-l','title-touch-shake-l','title-turned-on-shake-l']);
  finishLine();
  clickB();assert.equal(touches,3);
  assert.deepEqual(reveals,[['title-touch','title-turned-on',
    {type:'radial',...revealAt,duration:1000,feather:.16}]]);
  assert.ok(Math.abs(zone.y-938*720/1080)<1e-6);
  events.emit('shutdown');assert.ok(disposed);assert.equal(cancelled,priorAlpha===1);
  assert.equal(events.listenerCount('update'),0);
});
