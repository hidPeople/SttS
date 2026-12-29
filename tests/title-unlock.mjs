import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import EventEmitter from 'eventemitter3';
import ts from 'typescript';

const transpile = code => ts.transpileModule(code, {compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
const hold = readFileSync('src/ui/holdUnlock.ts','utf8').replace(/^import .*$/m,'').replace('export function','function');
const source = ts.createSourceFile('TitleScene.ts',readFileSync('src/scenes/TitleScene.ts','utf8'),ts.ScriptTarget.Latest,true);
const methods = source.statements.find(ts.isClassDeclaration).members
  .filter(n=>['createNewGameButton','beginUnlockPaint'].includes(n.name?.getText(source))).map(n=>n.getText(source));
const code = transpile(hold + '\nclass Title { '+methods.join('\n')+' }');

function setup(ends = [], manual = false) {
  let now = 0, clicks = 0, progress = 0;
  const win = new EventTarget();
  const sounds=[];
  const start = key => {
    sounds.push(key);
    return () => sounds.push('stop');
  };
  const settings = { value: { gallery:{clearedPrologueEndingIds:ends}, newGameUnlocked:manual },
    update(patch) {Object.assign(this.value,patch);} };
  const Title = new Function('performance','window','USER_SETTINGS','EVENT_BATTLES','CRAYON_COLORS','playInterruptibleSe','playSe',
    'const MENU_X=0,MENU_TOP=0,BUTTON_WIDTH=320,BUTTON_HEIGHT=52;'+code+';return Title;')(
    {now:()=>now},win,settings,{prologue:{victoryConversationId:'prologueAfterBattle'}}, {button:1},start,key=>sounds.push(key));
  const root = {alpha:0.72, add(){},setAlpha(a){this.alpha=a;}};
  const label = {color:'#7a828d', alpha:1, setColor(c){this.color=c;return this;},setAlpha(a){this.alpha=a;}};
  const bg = Object.assign(new EventEmitter(),{displayWidth:320,setInteractive(){},beginFillSweep(color,alpha){
    assert.equal(alpha,0.72);
    return p=>{
      const changed=Math.floor(p*8)>Math.floor(progress*8);
      progress=p;return changed;
    };
  }});
  const scene = Object.assign(new Title(),{titleUi:{visible:true},input:new EventEmitter(),events:new EventEmitter(),ui:x=>x,
    enableButton(target,action){target.on('pointerup',action);target.on('pointerover',()=>{});},
    createButton(x,y,w,h,caption,action,enabled){
      if(enabled)this.enableButton(bg,action);
      return {bg,root,text:label};
    },showNewGameChoice(){clicks++;}});
  scene.createNewGameButton();
  const pointer = {button:0,leftButtonDown:()=>true};
  return {scene, bg, win, settings, root, label, sounds, press:()=>bg.emit('pointerdown',pointer),
    release(){bg.emit('pointerup',pointer);scene.input.emit('pointerup',pointer);},
    tick(ms){now+=ms;scene.events.emit('postupdate');return progress;},clicks:()=>clicks};
}

test('New Game accepts END or a manual unlock. BAD END alone adds no button actions or hover sound',()=>{
  for (const [ends,manual,expected] of [[[],false,0],[['prologueDefeat1','prologueDefeat2'],false,0],
    [['prologueAfterBattle'],false,1],[[],true,1]]) {
    const h=setup(ends,manual);
    assert.equal(h.bg.listenerCount('pointerover'),expected);
    h.release();assert.equal(h.clicks(),expected);
  }
});

test('two seconds of uninterrupted real time unlocks without activating New Game on release',()=>{
  const h=setup();
  h.press();assert.equal(h.tick(1000),0.5);
  h.release();assert.equal(h.tick(0),0);
  h.press();h.tick(1999);assert.equal(h.settings.value.newGameUnlocked,false);
  h.tick(1);assert.equal(h.settings.value.newGameUnlocked,true);
  h.release();assert.equal(h.clicks(),0);
  assert.equal(h.scene.events.listenerCount('postupdate'),0);
  h.press();h.release();assert.equal(h.clicks(),1);
});

test('unlock keeps one intact label at locked brightness until the background is painted',()=>{
  const h=setup();h.press();
  for(const dt of [750,500,749]) {
    h.tick(dt);
    assert.equal(h.label.alpha*h.root.alpha,0.72);
    assert.equal(h.label.color,'#7a828d');
  }
  h.release();
  assert.equal(h.root.alpha,0.72);
  assert.equal(h.label.alpha,1);
  assert.equal(h.label.color,'#7a828d');
  h.press();h.tick(2000);h.release();
  assert.equal(h.label.color,'#f8fafc');
  assert.equal(h.label.alpha*h.root.alpha,1);
});

test('painting restarts the pencil only on a new stroke frame and ends with one confirmation',()=>{
  const h=setup();h.press();h.tick(250);h.tick(20);
  assert.deepEqual(h.sounds,['newGameStroke']);
  h.tick(250);
  assert.deepEqual(h.sounds,['newGameStroke','stop','newGameStroke']);
  h.release();
  assert.equal(h.sounds.at(-1),'stop');
  assert.equal(h.bg.listenerCount('destroy'),1);
  h.sounds.length=0;
  h.press();h.tick(1000);h.tick(1000);h.tick(2000);h.release();
  assert.deepEqual(h.sounds,['newGameStroke','stop','confirm']);
  assert.equal(h.bg.listenerCount('destroy'),0);
  const early=setup();early.press();early.tick(400);early.bg.emit('destroy');
  assert.deepEqual(early.sounds,['newGameStroke','stop']);
});

test('leaving the button, losing focus, or opening a menu cancels the hold',()=>{
  for (const interrupt of [h=>h.bg.emit('pointerout'), h=>h.win.dispatchEvent(new Event('blur')),
    h=>{h.scene.newGameChoice={};}, h=>{h.scene.titleUi.visible=false;}, h=>h.scene.input.emit('gameout')]) {
    const h=setup();h.press();h.tick(1200);interrupt(h);
    assert.equal(h.tick(900),0);
    assert.deepEqual(h.sounds,['newGameStroke','stop']);
    assert.equal(h.settings.value.newGameUnlocked,false);
    assert.equal(h.bg.listenerCount('pointerup'),0);
  }
});
