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

  const api = new Function('exports','performance','requestAnimationFrame','cancelAnimationFrame','paintSelection',code+';return {...exports,holdPaint};')(
    {}, {now:()=>now}, f=>{frames.add(f);return f;}, f=>frames.delete(f),
    () => ({hold:parent=>hold(button,{width:80,height:40},parent,{strokes:[],w:80}),paint:(p,dark)=>calls.push(['paint',p,dark]),reveal:p=>calls.push(['reveal',p]),remove:()=>calls.push('clear')}));
  const hold = api.holdPaint;
  const step = ms => {now+=ms;for(const f of [...frames]){frames.delete(f);f(now);}};
  return {api,scene,button,target,step,calls,returns,removed};
}

test('ordinary events stay immediate, only panel opens wait for paint and reject repeated activation',()=>{
  const {api,scene,button,step,calls}=setup();
  api.activateButton(button,()=>calls.push('toggle'));
  api.openPanel(scene,()=>calls.push('no button'));
  api.activateButton(button,()=>api.openPanel(scene,()=>calls.push('dialog')));
  api.activateButton(button,()=>calls.push('repeat'));
  assert.deepEqual(calls,['toggle','no button']);
  step(175);
  assert.deepEqual(calls.slice(2),[['paint',1,false],'dialog','clear']);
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
