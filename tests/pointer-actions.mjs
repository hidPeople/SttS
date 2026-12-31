import test from 'node:test';
import assert from 'node:assert/strict';
import EventEmitter from 'eventemitter3';
import fs from 'node:fs';
import ts from 'typescript';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const {onBackdropClick,onPrimaryClick,emitPrimaryClick,installPointerBack,pointerActionHandled,markPointerActionHandled}=await server.ssrLoadModule('/src/ui/pointerActions.ts');
const {menuScope,openMenuPage,closeMenuPage}=await server.ssrLoadModule('/src/ui/menuPage.ts');
const {openRunHelp}=await server.ssrLoadModule('/src/ui/runHelp.ts');
const {openMenuConfirmation}=await server.ssrLoadModule('/src/ui/menuConfirmation.ts');
await server.close();

test('only left clicks activate controls; keyboard confirmation ignores the last physical button',()=>{
 const object=new EventEmitter(),calls=[];
 onPrimaryClick(object,p=>calls.push([p.button,p.x,p.event]));
 for(const button of [1,2,3,4])object.emit('pointerup',{button});
 assert.deepEqual(calls,[]);
 object.emit('pointerup',{button:0,x:20});
 const actual={button:2,x:80,event:{}};emitPrimaryClick(object,actual);
 assert.deepEqual(calls,[[0,20,undefined],[0,80,undefined]]);assert.equal(actual.button,2);assert.ok(actual.event);
});

test('backdrop cancels a primary click but not a drag released outside a control',()=>{
 const shade=new EventEmitter(); let calls=0;
 onBackdropClick(shade,()=>calls++);
 shade.emit('pointerup',{button:0,downTime:5});
 shade.emit('pointerdown',{button:2,downTime:8});shade.emit('pointerup',{button:2,downTime:8});
 assert.equal(calls,0);
 shade.emit('pointerdown',{button:0,downTime:12});shade.emit('pointerup',{button:0,downTime:12});
 assert.equal(calls,1);
});

test('right click runs one back action, delegates novel input and removes listeners on shutdown',()=>{
 const canvas=new EventTarget(),scene={input:new EventEmitter(),events:new EventEmitter(),game:{canvas,scene:{getScenes:()=>[scene]}}};
 let backs=0,delegate=false;
 installPointerBack(scene,()=>{if(delegate)return false;backs++;return true;});
 for(const button of [0,1,3,4])scene.input.emit('pointerup',{button,event:{}});
 assert.equal(backs,0);
 const pointer={button:2,event:{}};scene.input.emit('pointerup',pointer);
 assert.equal(backs,1);assert.equal(pointerActionHandled(pointer),true);
 scene.input.emit('pointerup',pointer);assert.equal(backs,1);
 delegate=true;const novel={button:2,event:{}};scene.input.emit('pointerup',novel);
 assert.equal(pointerActionHandled(novel),false);assert.equal(backs,1);
 delegate=false;scene.game.scene.getScenes=()=>[scene,{}];scene.input.emit('pointerup',{button:2,event:{}});assert.equal(backs,1);
 scene.game.scene.getScenes=()=>[scene];
 const context=new Event('contextmenu',{cancelable:true});canvas.dispatchEvent(context);assert.equal(context.defaultPrevented,true);
 scene.events.emit('shutdown');assert.equal(scene.input.listenerCount('pointerup'),0);
 const after=new Event('contextmenu',{cancelable:true});canvas.dispatchEvent(after);assert.equal(after.defaultPrevented,false);
});

function sceneClass(name) {
 const file=`src/scenes/${name}.ts`,source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const cls=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text===name);
 const methods=cls.members.filter(n=>['goBack','isModalOpen','showConfirmDialog','showHelpPage'].includes(n.name?.getText(source))).map(n=>n.getText(source)).join('\n');
 const code=ts.transpileModule(`class Harness {${methods}}`,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 const deps={playSe:()=>{},isNavigationInProgress:()=>false,openRunHelp,emitPrimaryClick,openMenuConfirmation,openMenuPage,closeMenuPage,onPrimaryClick,
  GAME_FONT:'',SETTINGS_STATE:{language:'ja'},TURN_START_EP_RECOVERY:1,TURN_START_DRAW_COUNT:5,
  cardTermDescription:()=>'',RUN_STATE:{relicIds:[]}};
 return new Function(...Object.keys(deps),code+';return Harness;')(...Object.values(deps));
}

test('Escape and right-click back follow the modal cancel action before closing menus',()=>{
 for(const name of ['BattleScene','RewardScene','DefeatEventScene']) {
  const Harness=sceneClass(name),h=new Harness(),calls=[];
  Object.assign(h,{settingsButtonBg:{parentContainer:{visible:true}},modalOverlay:{visible:true},modalBack:()=>calls.push('no'),hideModal:()=>calls.push('close'),showSettingsMenu:()=>calls.push('settings')});
  h.goBack();assert.deepEqual(calls,['no']);
  h.modalBack=()=>h.hideModal();h.goBack();assert.deepEqual(calls,['no','close']);
  h.settingsButtonBg=Object.assign(new EventEmitter(),{parentContainer:{visible:true},input:{enabled:true},scene:{input:{activePointer:{button:2}}}});
  onPrimaryClick(h.settingsButtonBg,()=>calls.push('settings'));
  h.showSettingsMenu=()=>assert.fail('must activate the settings button');
  h.modalOverlay.visible=false;h.goBack();assert.equal(calls.at(-1),'settings');
 }
});


test('help and confirmations preserve settings and restore its input scope on every back path',()=>{
 for(const name of ['BattleScene','RewardScene','DefeatEventScene','MapScene']){
  const Harness=sceneClass(name),h=new Harness(),actions=[];
  const control=()=>Object.assign(new EventEmitter(),{
   setInteractive(){return this;},setStrokeStyle(){return this;},setOrigin(){return this;},
  });
  const menu={scene:h,visible:true,children:['settings'],add(dialog){this.children.push(dialog);}};
  h.settingsButtonBg={parentContainer:{visible:true}};
  h.modalOverlay=menu;
  h.uiText=en=>en;
  h.centerStyle=h.centerTextStyle=()=>({});
  h.player={relicIds:[]};h.effects={player:h.player};h.hideModal=()=>actions.push('close settings');
  h.modalBack=()=>actions.push('close settings');
  h.add={rectangle:control,text:control,container:()=>Object.assign(new EventEmitter(),{
   children:[],add(children){this.children.push(...[children].flat());},
   destroy(){menu.children.splice(menu.children.indexOf(this),1);this.emit('destroy');},
  })};
  h.createModalButton=h.createButton=(_x,_y,_w,_h,_label,activate)=>({activate});
  for(const back of ['button','backdrop','escape']){
   h.showHelpPage();
   const page=menuScope(menu);
   assert.notEqual(page,menu);
   assert.deepEqual(menu.children,['settings',page]);
   if(back==='button')page.children.at(-1).activate();
   else if(back==='backdrop')for(const event of ['pointerdown','pointerup'])page.children[0].emit(event,{button:0,downTime:10});
   else h.goBack();
   assert.equal(menuScope(menu),menu);
   assert.deepEqual(menu.children,['settings']);
   assert.deepEqual(actions,[]);
  }
  const open=()=>{
   h.showConfirmDialog('continue?',()=>actions.push('confirm'));
   assert.deepEqual(menu.children,['settings',menuScope(menu)]);
   return menuScope(menu).children;
  };
  open().at(-1).activate();
  assert.equal(menuScope(menu),menu);
  const shade=open()[0];
  for(const event of ['pointerdown','pointerup'])shade.emit(event,{button:0,downTime:8});
  assert.equal(menuScope(menu),menu);
  open();h.goBack();
  assert.deepEqual(menu.children,['settings']);
  assert.deepEqual(actions,[]);
  open().at(-2).activate();
  assert.deepEqual(actions,['confirm']);
  assert.deepEqual(menu.children,['settings',menuScope(menu)]);
  h.goBack();h.goBack();
  assert.deepEqual(actions,['confirm','close settings']);
 }
});

test('opacity drag releases are consumed without consuming later independent clicks',()=>{
 const file='src/ui/conversationSurface.ts',source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const cls=source.statements.find(n=>ts.isClassDeclaration(n));
 const method=cls.members.find(n=>n.name?.getText(source)==='pointerUp').getText(source);
 const code=ts.transpileModule('class Drag {'+method+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 const sounds=[];
 const Drag=new Function('markPointerActionHandled','playSe',code+';return Drag;')(markPointerActionHandled,key=>sounds.push(key)),drag=new Drag();
 const release={button:0,event:{}};drag.dragging=true;drag.pointerUp(release);
 assert.equal(pointerActionHandled(release),true);assert.equal(drag.dragging,false);assert.deepEqual(sounds,['controlOff']);
 const click={button:0,event:{}};drag.pointerUp(click);assert.equal(pointerActionHandled(click),false);
});
