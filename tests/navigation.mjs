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
  const button = {scene,getBounds(){}};
  const api = new Function('exports','performance','requestAnimationFrame','cancelAnimationFrame','paintSelection',code+';return exports;')(
    {}, {now:()=>now}, f=>{frames.add(f);return f;}, f=>frames.delete(f),
    () => ({paint:(p,dark)=>calls.push(['paint',p,dark]),reveal:p=>calls.push(['reveal',p]),remove:()=>calls.push('clear')}));
  const step = ms => {now+=ms;for(const f of [...frames]){frames.delete(f);f(now);}};
  return {api,scene,button,target,step,calls};
}

test('ordinary events stay immediate, only panel opens wait for paint and reject repeated activation',()=>{
  const {api,scene,button,step,calls}=setup();
  api.activateButton(button,()=>calls.push('toggle'));
  api.openPanel(scene,()=>calls.push('no button'));
  api.activateButton(button,()=>api.openPanel(scene,()=>calls.push('dialog')));
  api.activateButton(button,()=>calls.push('repeat'));
  assert.deepEqual(calls,['toggle','no button']);
  step(175);
  assert.deepEqual(calls.slice(2),[['paint',1,false],'clear','dialog']);
  api.activateButton(button,()=>calls.push('settings'),true);
  step(175);
  assert.equal(calls.at(-1),'settings');
});

for(const event of ['create','resume']) test('arbitrary destination waits for '+event+' and first render',()=>{
  const {api,scene,button,target,step,calls}=setup();
  api.activateButton(button,()=>api.startScreen(scene,'FutureMap'));
  step(175);
  assert.deepEqual(calls,[['paint',1,true]]);
  step(45);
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
